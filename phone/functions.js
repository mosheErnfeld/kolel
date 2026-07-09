import pool from './db.js';
import axios from 'axios';
import FormData from 'form-data';
import path from 'path';
import os from 'os';
import fs from 'fs';
import dayjs from 'dayjs';
import { parseBuffer, parseFile } from 'music-metadata';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
dayjs.extend(customParseFormat);
import dotenv from 'dotenv';
dotenv.config();
import { SpeechClient } from '@google-cloud/speech';
import textToSpeech from '@google-cloud/text-to-speech';
process.env.GOOGLE_APPLICATION_CREDENTIALS = './tokens/token_google.json';
const speechClient = new SpeechClient({
    clientConfig: {
        interfaces: {
            'google.cloud.speech.v1.Speech': {
                retry_codes: {
                    recognize: [],
                    longRunningRecognize: []
                }
            }
        }
    }
});
const ttsClient = new textToSpeech.TextToSpeechClient();
import util from 'util';
import PQueue from 'p-queue';
const sttQueue = new PQueue({
    interval: 1000,
    intervalCap: 2,
    concurrency: 1
});
const ttsQueue = new PQueue({
    interval: 60000,
    intervalCap: 600
});

export async function runsql(sql, params = null, retries = 3) {
    if (typeof sql !== 'string' || !sql.trim()) {
        const err = new Error('runsql called with invalid SQL');
        err.code = 'INVALID_SQL';
        throw err;
    }
    if (Array.isArray(params))
        params = params.map(v => v === undefined ? null : v);

    let connection;
    try {
        connection = await pool.getConnection();

        const isSelect = /^\s*SELECT/i.test(sql);
        const isInsert = /^\s*INSERT/i.test(sql);

        // תמיכה ב־Bulk Insert
        const isBulk = isInsert && Array.isArray(params) && Array.isArray(params[0]);
        if (isBulk) {
            const match = sql.match(/INSERT\s+INTO\s+([^\(]+)\s*\(([^\)]+)\)\s*VALUES\s*\(([^\)]+)\)/i);
            if (!match) throw new Error('Invalid bulk insert SQL format');
            const table = match[1].trim();
            const cols = match[2].split(',').map(c => c.trim());
            const valuesSql = [];
            const bulkParams = [];
            params.forEach(row => {
                valuesSql.push(`(${cols.map(() => '?').join(',')})`);
                cols.forEach(col => {
                    bulkParams.push(row[col] ?? null);
                });
            });
            sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES ${valuesSql.join(',')}`;
            const [stmt] = await connection.execute(sql, bulkParams);
            return stmt.affectedRows;
        }

        const [stmt] = await connection.execute(sql, params);
        let result;
        if (isSelect) result = stmt;
        else if (isInsert) result = stmt.insertId;
        else result = stmt.affectedRows;
        return result;
    } catch (err) {
        const isLockTimeout = err?.errno === 1205;
        const isTooManyConnections = err?.code === 'ER_CON_COUNT_ERROR' || err?.errno === 1040 || /Too many connections/i.test(err?.message || '');
        if (isLockTimeout && retries > 0) {
            const attempt = 4 - retries;
            const delayMs = 500 * Math.pow(2, attempt - 1);
            console.warn(`Lock timeout ${sql}. Retrying in ${delayMs}ms... (${retries} attempts left)`);
            await new Promise(resolve => setTimeout(resolve, delayMs));
            return runsql(sql, params, retries - 1);
        }
        console.error('SQL Error:', err);
        console.error(sql, params);
        // if (err.errno === 1205 && retries > 0) {
        //     console.warn(`Lock timeout ${sql}. Retrying... (${retries} attempts left)`);
        //     if (connection) connection.release();
        //     await new Promise(resolve => setTimeout(resolve, 500));
        //     return runsql(sql, params, retries - 1);
        // }
        if (!isTooManyConnections && !isLockTimeout) {
            let logConn;
            try {
                logConn = await pool.getConnection();
                await logConn.execute('INSERT INTO errors (err, message, thesql, params) VALUES (?, ?, ?, ?)',
                    [err.code || null, err.message || null, sql || null, JSON.stringify(params ?? null)]);
            } catch (logErr) {
                console.error('SQL Log Error:', logErr);
                console.error(sql, params);
            } finally {
                if (logConn) logConn.release();
            }
        }
        throw err;
    } finally {
        if (connection) connection.release();
    }
}

export function testTz(id) {
    id = String(id).trim();
    if (id.length !== 9 || isNaN(id) || id == "123456789" || id == "000000000") {
        return false;
    }
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        let digit = Number(id[i]);
        let weight = (i % 2 === 0) ? 1 : 2;
        let product = digit * weight;
        if (product > 9) {
            product -= 9;
        }
        sum += product;
    }
    return sum % 10 === 0;
}

export function testPhone(phone) {
    phone = String(phone).trim();
    const regex = /^0(5[0-9]|7[2-8]|3[2-9]|4[2-9]|8[2-9]|9[2-9])[-]?[0-9]{7}$/;
    return regex.test(phone);
}

export async function to_speech(text, outputFileName) {
    // text = 'שלום וברכה מה נשמע?';
    // output = 'output'
    // let pitch;//גובה צליל -20 עד 20, ברירת מחדל 0.0
    // let speakingRate;//קצב דיבור 0.25 עד 4, ברירת מחדל 1
    const request = {
        input: { text: text },
        voice: { languageCode: 'he-IL', ssmlGender: 'MALE', name: 'he-IL-Standard-D' },
        audioConfig: { audioEncoding: 'MP3' },
    };

    const response = await safeSynthesize(request);
    const writeFile = util.promisify(fs.writeFile);
    const filePath = `/mnt/data/messages/${outputFileName}.mp3`;
    await writeFile(filePath, response.audioContent, 'binary');
    return filePath;
}

async function safeSynthesize(request) {
    for (let i = 0; i < 3; i++) {
        try {
            // מוסיפים ל־queue כדי לשלוט על מספר הקריאות בדקה
            const [response] = await ttsQueue.add(() => ttsClient.synthesizeSpeech(request));
            return response;
        } catch (err) {
            if (err.code === 8) { // RATE_LIMIT_EXCEEDED
                await new Promise(res => setTimeout(res, 500 * (i + 1)));
            } else throw err;
        }
    }
    throw new Error('Failed to synthesize speech after 3 attempts');
}

import crypto from 'crypto';
export function getRandomToken() {
    const buffer = crypto.randomBytes(10); // יצירת בתים אקראיים
    return buffer.toString('hex'); // המרת הבתים למחרוזת Hex
}

export async function uploadFile(token, path, name, new_name, autonum = false) {
    axios.defaults.baseURL = 'https://www.call2all.co.il/ym/api/';

    let uploadPath = autonum
        ? `ivr2:${path}` // אם יש מיספור אוטומטי
        : `ivr2:${path}/${new_name}.wav`; // אם אין מיספור אוטומטי

    if (!fs.existsSync(name)) throw new Error(`file ${name} not exists`);

    const form = new FormData();
    form.append('file', fs.createReadStream(name));
    try {
        const { data } = await axios.post('UploadFile', form, {
            headers: form.getHeaders(),
            params: {
                token: token,
                convertAudio: 1,
                path: uploadPath,
                autoNumbering: autonum
            }
        });
        // console.log(data);
        if (data.responseStatus !== "OK") {
            console.error({
                name: name,
                params: {
                    token: token,
                    convertAudio: 1,
                    path: uploadPath,
                    autoNumbering: autonum
                }
            });
        }
        return data;
    } catch (error) {
        console.error('Error uploading file:', error);
        return { "responseStatus": "error" }
    }
};

export async function messages(text) {
    if (!text) {
        return { type: 'text', data: " " };
    }
    let token = process.env.YEMOT_TOKEN;
    let test_message = await runsql(`select * from messages where text = ?`, [text]);
    if (test_message.length > 0) {
        return { type: 'file', data: `/messages/${test_message[0]["name"]}` };
    } else {
        try {
            let name = getRandomToken();
            let full_path = name.substring(0, 2) + `/${name}`;
            let speech = await to_speech(text, name);
            if (!fs.existsSync(`/mnt/data/messages/${name}.mp3`))
                throw new Error(`file ${name} not exists`);
            // await fetch(`https://www.call2all.co.il/ym/api/UpdateExtension?token=${token}&path=ivr2:messages/${full_path}`);
            let yemot = await uploadFile(token, "messages", `/mnt/data/messages/${name}.mp3`, full_path);
            if (yemot.responseStatus !== "OK") {
                throw new Error("שגיאה בימות המשיח: " + yemot.message);
            }
            let insert = await runsql(`insert into messages (text,name) values (?, ?)`, [text, full_path]);
            if (insert == "error")
                throw new Error("שגיאה בהכנסה לDB");
            return { type: 'file', data: `/messages/${full_path}` };
        } catch (error) {
            console.error(`Uncaught error:`, error);
            return { type: 'text', data: text };
        }
    }
}

export async function to_text(audioFilePath, phrases = null) {
    let tmpFile;
    try {
        tmpFile = path.join(os.tmpdir(), getRandomToken() + '.wav');
        const response = await axios({
            url: audioFilePath,
            method: 'GET',
            responseType: 'stream'
        });
        await new Promise((resolve, reject) => {
            const w = fs.createWriteStream(tmpFile);
            response.data.pipe(w);
            response.data.on('error', reject);
            w.on('finish', resolve);
        });
        const metadata = await parseFile(tmpFile);

        // const response = await axios.get(audioFilePath, { responseType: 'arraybuffer' });
        // const audioBuffer = response.data;
        // const metadata = await parseBuffer(audioBuffer, 'audio/wav');
        const config = {
            encoding: 'LINEAR16',
            languageCode: 'he-IL',
            sampleRateHertz: metadata.format.sampleRate,
            ...(Array.isArray(phrases) && phrases.length > 0 && {
                speechContexts: [{ phrases, boost: 15 }]
            })
        };
        let resp;
        if (metadata.format.duration >= 60) {
            throw new Error('אודיו ארוך מדי ל-recognize (חייב LongRunningRecognize)');
        }

        const audioContent = fs.readFileSync(tmpFile)/*.toString('base64')*/;
        // const audioContent = audioBuffer.toString('base64');
        [resp] = await sttQueue.add(() =>
            speechClient.recognize({
                audio: { content: audioContent },
                config
            })
        );
        const transcription = resp.results.map(r => r.alternatives[0].transcript).join('\n');
        if (!Array.isArray(phrases) || phrases.length === 0) {
            return transcription;
        }
        return phrases
            .filter(p => {
                const p1 = p.replace(/שד'/g, 'שדרות').replace(/[^א-ת ]/g, '');
                const p2 = p.replace(/שד'/g, 'שדרות').replace(/[^א-ת ]/g, ' ');
                return (
                    p1.includes(transcription) ||
                    transcription.includes(p1) ||
                    p2.includes(transcription) ||
                    transcription.includes(p2));
            }).map(p => ({ name: p }));
    } catch (error) {
        console.error('שגיאה:', error.message || error);
        return 'error';
    } finally {
        tmpFile && fs.existsSync(tmpFile) && fs.unlinkSync(tmpFile);
    }
}

import { Resend } from 'resend';
export async function send_mail(from, to, sub, html, name_from, attachments = null) {
    const resend = new Resend(process.env.RESEND_TOKEN);
    (async function () {
        let obg = {
            from: name_from !== null && name_from !== "" && name_from !== " " ? `${name_from} <${from}@pniot-buses.com>` : `${from}@pniot-buses.com`,
            to: to,
            subject: sub,
            html: html,
        };
        if (attachments !== null) {
            obg.attachments = [attachments];
        }
        const { data, error } = await resend.emails.send(obg);
        if (error) {
            console.error({ error });
            return error;
        }
        return data;
    })();
}