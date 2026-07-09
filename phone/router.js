import { YemotRouter } from 'yemot-router2';
import express from 'express';
import { presence } from './phone_modules/presence.js';
import { send_mail } from './functions.js';

export const router = YemotRouter({
    // printLog: true,
    removeInvalidChars: true,
    uncaughtErrorHandler: (error, call) => {
        console.error(`Uncaught error:`, error);
        console.error(`Call url:`, call["req"]["originalUrl"]);
        console.error(`Call object:`, call["req"]["query"]);
        console.log(`Uncaught error in ${call.req.path} from ${call.phone}. error stack: ${error.stack}`);
        // send_mail("error", "a0533182466@gmail.com", "שגיאה בשרת בפרוייקט שמירת זמנים", `${error}<br>***<br>${error.stack}<br>***<br>${call["req"]["originalUrl"]}<br>***<br>${call["req"]["query"]}`, "שגיאה בשמירת הזמנים");
        return call.id_list_message([{ type: 'text', data: 'אירעה שגיאה' }]);
    }
});

router.get('/presence', presence);
export default router;
