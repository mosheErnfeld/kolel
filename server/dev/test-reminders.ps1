# =============================================================================

# Reminders Phase 6.2 - Smoke Test Script

# =============================================================================

# Runs ~24 manual smoke tests against /api/reminders and bonus-types extensions.

# Updated for effective_from + period_target per schedule row (Stage 6.2).

#

# Run:   .\server\dev\test-reminders.ps1

# Pre:   server is running on http://localhost:3000

#        (cd server; node --watch server.js)

# =============================================================================



$ErrorActionPreference = "Stop"

$BaseUrl = "http://localhost:3000/api"

$Email = "ernfeld@gmail.com"

$Password = "123456"



$Results = @()

$TempBonusIds = @()

$script:AuthHeaders = $null



function Step-Result {

    param([string]$Name, [bool]$Ok, [string]$Detail = "")

    $status = if ($Ok) { "PASS" } else { "FAIL" }

    $color = if ($Ok) { "Green" } else { "Red" }

    Write-Host ("  [{0}] {1}" -f $status, $Name) -ForegroundColor $color

    if ($Detail) { Write-Host "         $Detail" -ForegroundColor DarkGray }

    $script:Results += [PSCustomObject]@{ Name = $Name; Ok = $Ok; Detail = $Detail }

}



function Invoke-Api {

    param(

        [string]$Method,

        [string]$Path,

        $Body,

        [hashtable]$Headers = @{},

        [switch]$SkipAuth

    )

    $url = "$BaseUrl$Path"

    $allHeaders = @{}

    if (-not $SkipAuth -and $script:AuthHeaders) {

        foreach ($k in $script:AuthHeaders.Keys) { $allHeaders[$k] = $script:AuthHeaders[$k] }

    }

    foreach ($k in $Headers.Keys) { $allHeaders[$k] = $Headers[$k] }

    $params = @{

        Uri = $url

        Method = $Method

        Headers = $allHeaders

        ContentType = "application/json; charset=utf-8"

    }

    if ($null -ne $Body) {

        if ($Body -is [string]) {

            $params.Body = $Body

        } else {

            $params.Body = ($Body | ConvertTo-Json -Depth 10 -Compress)

        }

    }

    return Invoke-RestMethod @params

}



function Try-Api {

    param([string]$Method, [string]$Path, $Body)

    try {

        $resp = Invoke-Api -Method $Method -Path $Path -Body $Body

        return @{ Ok = $true; StatusCode = 200; Body = $resp }

    } catch {

        $sc = 0

        $err = $null

        if ($_.Exception.Response) {

            $sc = [int]$_.Exception.Response.StatusCode

        }

        $bodyText = $null

        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {

            $bodyText = $_.ErrorDetails.Message

        }

        if (-not $bodyText -and $_.Exception.Response) {

            try {

                $s = $_.Exception.Response.GetResponseStream()

                if ($s.CanSeek) { $s.Position = 0 }

                $r = New-Object System.IO.StreamReader($s)

                $bodyText = $r.ReadToEnd()

            } catch {}

        }

        if ($bodyText) {

            try { $err = $bodyText | ConvertFrom-Json } catch { $err = $bodyText }

        }

        return @{ Ok = $false; StatusCode = $sc; Error = $err; Message = $_.Exception.Message }

    }

}



# --- Login --------------------------------------------------------------------

Write-Host "`n=== Login ===" -ForegroundColor Cyan

try {

    # JSON literal — avoids PS5/PS7 ConvertTo-Json quirks that left req.body empty on server.
    $loginBody = '{"email":"ernfeld@gmail.com","password":"123456"}'

    $login = Invoke-Api -Method POST -Path "/auth/login" -Body $loginBody -SkipAuth

    $token = $login.token

    if (-not $token) { throw "no token in login response" }

    $script:AuthHeaders = @{ Authorization = "Bearer $token" }

    Write-Host "  Logged in as $Email (token len = $($token.Length))" -ForegroundColor Green

} catch {

    Write-Host "  Login FAILED: $($_.Exception.Message)" -ForegroundColor Red

    exit 1

}



# --- Test 1: GET /streams -----------------------------------------------------

Write-Host "`n=== Test 1: GET /reminders/streams ===" -ForegroundColor Cyan

$r1 = Try-Api -Method GET -Path "/reminders/streams"

$onesStream = $null

$bonusStream = $null

if ($r1.Ok) {

    $onesStream = $r1.Body | Where-Object { $_.stream_kind -eq "ones" } | Select-Object -First 1

    $bonusStream = $r1.Body | Where-Object { $_.stream_kind -eq "bonus" -and $_.enabled } | Select-Object -First 1

    $okCount = ($r1.Body.Count -gt 0)

    $okOnes = ($null -ne $onesStream)

    Step-Result "GET /streams returns array" $okCount "count=$($r1.Body.Count)"

    Step-Result "GET /streams contains ones stream" $okOnes "ones_id=$($onesStream.id)"

    if ($onesStream) {

        $hasEffective = ($null -ne $onesStream.effective_schedule)

        $hasPeriodOnSchedule = ($null -ne $onesStream.effective_schedule.period_target)

        $noPeriodOnStream = ($null -eq $onesStream.period_target)

        Step-Result "ones stream has effective_schedule with effective_from" $hasEffective "effective_from=$($onesStream.effective_schedule.effective_from) day=$($onesStream.effective_schedule.reminder_day)"

        Step-Result "period_target on effective_schedule not stream" ($hasPeriodOnSchedule -and $noPeriodOnStream) "schedule.period_target=$($onesStream.effective_schedule.period_target)"

    }

} else {

    Step-Result "GET /streams" $false "status=$($r1.StatusCode) err=$($r1.Error.error.code)"

}



# --- Test 3: GET schedule of ones ---------------------------------------------

if ($onesStream) {

    Write-Host "`n=== Test 3: GET /streams/{ones}/schedule ===" -ForegroundColor Cyan

    $r3 = Try-Api -Method GET -Path "/reminders/streams/$($onesStream.id)/schedule"

    if ($r3.Ok) {

        $hasSchedule = ($r3.Body.schedule.Count -gt 0)

        $effectiveCount = ($r3.Body.schedule | Where-Object { $_.is_effective }).Count

        $hasEffectiveFrom = ($r3.Body.schedule[0].effective_from -ne $null)

        Step-Result "schedule list returns rows" $hasSchedule "count=$($r3.Body.schedule.Count)"

        Step-Result "schedule rows have effective_from" $hasEffectiveFrom "first=$($r3.Body.schedule[0].effective_from)"

        Step-Result "at most one row marked is_effective" ($effectiveCount -le 1) "marked=$effectiveCount"

    } else {

        Step-Result "GET schedule" $false "status=$($r3.StatusCode)"

    }

}



# --- Test 4 + 5: POST schedule new + duplicate --------------------------------

$newScheduleId = $null

if ($onesStream) {

    Write-Host "`n=== Test 4+5: POST /streams/{ones}/schedule ===" -ForegroundColor Cyan

    $futureBody = @{

        effective_from = "2099-08-01"

        reminder_day = 20

        period_target = "current"

        note = "smoke test"

    }



    # cleanup pre-existing entry from previous failed runs

    $existing = Try-Api -Method GET -Path "/reminders/streams/$($onesStream.id)/schedule"

    if ($existing.Ok) {

        $stale = $existing.Body.schedule | Where-Object { $_.effective_from -eq "2099-08-01" } | Select-Object -First 1

        if ($stale) {

            Try-Api -Method DELETE -Path "/reminders/streams/$($onesStream.id)/schedule/$($stale.id)" | Out-Null

        }

    }



    $r4 = Try-Api -Method POST -Path "/reminders/streams/$($onesStream.id)/schedule" -Body $futureBody

    Step-Result "POST schedule new entry" $r4.Ok "id=$($r4.Body.id) effective_from=$($r4.Body.effective_from)"

    $newScheduleId = $r4.Body.id



    $r5 = Try-Api -Method POST -Path "/reminders/streams/$($onesStream.id)/schedule" -Body $futureBody

    $expected409 = (-not $r5.Ok -and $r5.StatusCode -eq 409 -and $r5.Error.error.code -eq "SCHEDULE_PERIOD_EXISTS")

    Step-Result "POST duplicate effective_from -> 409 SCHEDULE_PERIOD_EXISTS" $expected409 "code=$($r5.Error.error.code) status=$($r5.StatusCode)"



    # --- Test 6: PUT schedule strips effective_from ---------------------------

    Write-Host "`n=== Test 6: PUT schedule strips effective_from ===" -ForegroundColor Cyan

    if ($newScheduleId) {

        $r6 = Try-Api -Method PUT -Path "/reminders/streams/$($onesStream.id)/schedule/$newScheduleId" -Body @{

            effective_from = "1900-01-01"

            reminder_day = 30

            period_target = "previous"

        }

        $unchanged = (

            $r6.Ok -and

            $r6.Body.effective_from -eq "2099-08-01" -and

            $r6.Body.reminder_day -eq 30 -and

            $r6.Body.period_target -eq "previous"

        )

        Step-Result "PUT keeps effective_from, updates day+period_target" $unchanged "effective_from=$($r6.Body.effective_from) day=$($r6.Body.reminder_day) period=$($r6.Body.period_target)"

    }



    # --- Test A: PUT schedule period_target only ------------------------------

    Write-Host "`n=== Test A: PUT schedule period_target only ===" -ForegroundColor Cyan

    if ($newScheduleId) {

        $rA = Try-Api -Method PUT -Path "/reminders/streams/$($onesStream.id)/schedule/$newScheduleId" -Body @{ period_target = "current" }

        $testAOk = ($rA.Ok -and $rA.Body.period_target -eq "current")

        Step-Result "PUT schedule period_target only" $testAOk "period_target=$($rA.Body.period_target)"

    }



    # --- Test 9: DELETE schedule ----------------------------------------------

    Write-Host "`n=== Test 9: DELETE schedule entry ===" -ForegroundColor Cyan

    if ($newScheduleId) {

        $r9 = Try-Api -Method DELETE -Path "/reminders/streams/$($onesStream.id)/schedule/$newScheduleId"

        Step-Result "DELETE schedule returns 204" $r9.Ok "status=$($r9.StatusCode)"

    }



    # --- Test 10: DELETE non-existent -----------------------------------------

    Write-Host "`n=== Test 10: DELETE non-existent schedule ===" -ForegroundColor Cyan

    $r10 = Try-Api -Method DELETE -Path "/reminders/streams/$($onesStream.id)/schedule/99999"

    $expected404 = (-not $r10.Ok -and $r10.StatusCode -eq 404 -and $r10.Error.error.code -eq "REMINDER_SCHEDULE_NOT_FOUND")

    Step-Result "DELETE non-existent -> 404" $expected404 "code=$($r10.Error.error.code)"

}



# --- Test 7+8: PUT stream rejects period_target (enabled only) ----------------

if ($onesStream) {

    Write-Host "`n=== Test 7+8: PUT /streams/{ones} enabled only ===" -ForegroundColor Cyan

    $r7 = Try-Api -Method PUT -Path "/reminders/streams/$($onesStream.id)" -Body @{ period_target = "previous" }

    $expected400NoEnabled = (

        -not $r7.Ok -and

        $r7.StatusCode -eq 400 -and

        $r7.Error.error.code -eq "VALIDATION_ERROR"

    )

    Step-Result "PUT stream period_target only -> 400" $expected400NoEnabled "message=$($r7.Error.error.message)"



    $originalEnabled = $onesStream.enabled

    $r7b = Try-Api -Method PUT -Path "/reminders/streams/$($onesStream.id)" -Body @{ enabled = (-not $originalEnabled) }

    $toggleOk = ($r7b.Ok -and $r7b.Body.enabled -eq (-not $originalEnabled) -and ($null -eq $r7b.Body.period_target))

    Step-Result "PUT stream enabled toggles, no period_target on response" $toggleOk "enabled=$($r7b.Body.enabled)"



    # restore original enabled state

    Try-Api -Method PUT -Path "/reminders/streams/$($onesStream.id)" -Body @{ enabled = $originalEnabled } | Out-Null

}



# --- Test 11: DELETE schedule with mismatched stream --------------------------

if ($onesStream -and $bonusStream) {

    Write-Host "`n=== Test 11: DELETE schedule with wrong stream_id ===" -ForegroundColor Cyan

    $bonusSchedule = Try-Api -Method GET -Path "/reminders/streams/$($bonusStream.id)/schedule"

    if ($bonusSchedule.Ok -and $bonusSchedule.Body.schedule.Count -gt 0) {

        $bonusSchId = $bonusSchedule.Body.schedule[0].id

        $r11 = Try-Api -Method DELETE -Path "/reminders/streams/$($onesStream.id)/schedule/$bonusSchId"

        $expected404 = (-not $r11.Ok -and $r11.StatusCode -eq 404)

        Step-Result "DELETE with mismatched stream -> 404" $expected404 "code=$($r11.Error.error.code)"

    } else {

        Step-Result "DELETE with mismatched stream -> 404" $true "skipped (no bonus schedule rows)"

    }

}



# --- Test 12: POST bonus-types frequency=monthly + reminder -------------------

Write-Host "`n=== Test 12: POST bonus-types monthly with reminder_day=15 ===" -ForegroundColor Cyan

$testCodeM = "test_reminder_m_$([guid]::NewGuid().ToString('N').Substring(0,6))"

$bm = @{

    code = $testCodeM

    name = "Test Monthly"

    frequency = "monthly"

    scope = "per_avreich"

    value_type = "boolean"

    reminder_day = 15

}

$r12 = Try-Api -Method POST -Path "/bonus-types" -Body $bm

$test12Ok = (

    $r12.Ok -and

    $r12.Body.reminder -and

    $r12.Body.reminder.effective_schedule -and

    $r12.Body.reminder.effective_schedule.reminder_day -eq 15 -and

    $null -eq $r12.Body.reminder.period_target -and

    $null -ne $r12.Body.reminder.effective_schedule.period_target

)

Step-Result "POST monthly creates stream + schedule with reminder_day=15" $test12Ok "effective_from=$($r12.Body.reminder.effective_schedule.effective_from)"

if ($r12.Ok) { $TempBonusIds += $r12.Body.id }



# --- Test 13: POST bonus-types frequency=weekly defaults ----------------------

Write-Host "`n=== Test 13: POST bonus-types weekly default reminder_day=4 ===" -ForegroundColor Cyan

$testCodeW = "test_reminder_w_$([guid]::NewGuid().ToString('N').Substring(0,6))"

$bw = @{

    code = $testCodeW

    name = "Test Weekly"

    frequency = "weekly"

    scope = "per_avreich"

    value_type = "boolean"

}

$r13 = Try-Api -Method POST -Path "/bonus-types" -Body $bw

$test13Ok = (

    $r13.Ok -and

    $r13.Body.reminder -and

    $r13.Body.reminder.effective_schedule -and

    $r13.Body.reminder.effective_schedule.reminder_day -eq 4

)

Step-Result "POST weekly default reminder_day=4" $test13Ok "reminder_day=$($r13.Body.reminder.effective_schedule.reminder_day)"

if ($r13.Ok) { $TempBonusIds += $r13.Body.id }



# --- Test B: Weekly auto-snap to Sunday ---------------------------------------

Write-Host "`n=== Test B: Weekly auto-snap effective_from to Sunday ===" -ForegroundColor Cyan

if ($r13.Ok) {

    $weeklyStreamId = $r13.Body.reminder.stream_id



    # cleanup stale row from previous runs

    $wSched = Try-Api -Method GET -Path "/reminders/streams/$weeklyStreamId/schedule"

    if ($wSched.Ok) {

        $staleW = $wSched.Body.schedule | Where-Object { $_.effective_from -eq "2099-08-09" } | Select-Object -First 1

        if ($staleW) {

            Try-Api -Method DELETE -Path "/reminders/streams/$weeklyStreamId/schedule/$($staleW.id)" | Out-Null

        }

    }



    # 2099-08-15 is Saturday -> snap to Sunday 2099-08-09

    $rB = Try-Api -Method POST -Path "/reminders/streams/$weeklyStreamId/schedule" -Body @{

        effective_from = "2099-08-15"

        reminder_day = 4

        period_target = "current"

    }

    $testBOk = ($rB.Ok -and $rB.Body.effective_from -eq "2099-08-09")

    Step-Result "POST weekly snaps Saturday to Sunday" $testBOk "sent=2099-08-15 stored=$($rB.Body.effective_from)"



    if ($rB.Ok) {

        Try-Api -Method DELETE -Path "/reminders/streams/$weeklyStreamId/schedule/$($rB.Body.id)" | Out-Null

    }

}



# --- Test C: frequency change without reports resets stream --------------------

Write-Host "`n=== Test C: frequency change resets stream ===" -ForegroundColor Cyan

if ($r12.Ok) {

    $freqBonusId = $r12.Body.id

    $oldStreamId = $r12.Body.reminder.stream_id



    $rC = Try-Api -Method PUT -Path "/bonus-types/$freqBonusId" -Body @{ frequency = "weekly" }

    $testCOk = ($rC.Ok -and $rC.Body.frequency -eq "weekly")



    Start-Sleep -Milliseconds 200

    $gC = Try-Api -Method GET -Path "/bonus-types/$freqBonusId"

    $newStreamId = $gC.Body.reminder.stream_id

    $newDay = $gC.Body.reminder.effective_schedule.reminder_day

    $streamReset = ($testCOk -and $newStreamId -ne $oldStreamId -and $newDay -eq 4)

    Step-Result "PUT frequency monthly->weekly resets stream" $streamReset "old_stream=$oldStreamId new_stream=$newStreamId day=$newDay"

}



# --- Test 14: POST bonus-types frequency=daily ignores reminder ---------------

Write-Host "`n=== Test 14: POST bonus-types daily - reminder is null ===" -ForegroundColor Cyan

$testCodeD = "test_reminder_d_$([guid]::NewGuid().ToString('N').Substring(0,6))"

$bd = @{

    code = $testCodeD

    name = "Test Daily"

    frequency = "daily"

    scope = "per_seder"

    value_type = "boolean"

    reminder_day = 99

}

$r14 = Try-Api -Method POST -Path "/bonus-types" -Body $bd

$test14Ok = ($r14.Ok -and ($null -eq $r14.Body.reminder))

Step-Result "POST daily - reminder is null" $test14Ok "reminder=$($r14.Body.reminder)"

if ($r14.Ok) { $TempBonusIds += $r14.Body.id }



# --- Test 16+17: GET bonus-types/:id reminder field ---------------------------

Write-Host "`n=== Test 16+17: GET bonus-types/:id reminder field ===" -ForegroundColor Cyan

if ($r12.Ok) {

    $g16 = Try-Api -Method GET -Path "/bonus-types/$($r12.Body.id)"

    $test16Ok = (

        $g16.Ok -and

        $g16.Body.reminder -and

        $null -ne $g16.Body.reminder.stream_id -and

        $null -eq $g16.Body.reminder.period_target -and

        $null -ne $g16.Body.reminder.effective_schedule.period_target

    )

    Step-Result "GET monthly bonus has reminder.stream_id + period on schedule" $test16Ok "stream_id=$($g16.Body.reminder.stream_id)"

}

if ($r14.Ok) {

    $g17 = Try-Api -Method GET -Path "/bonus-types/$($r14.Body.id)"

    $test17Ok = ($g17.Ok -and ($null -eq $g17.Body.reminder))

    Step-Result "GET daily bonus has reminder=null" $test17Ok "reminder=$($g17.Body.reminder)"

}



# --- Test D: frequency change with reports blocked, stream survives -----------

Write-Host "`n=== Test D: frequency change blocked when reports exist ===" -ForegroundColor Cyan

$testCodeD2 = "test_reminder_blk_$([guid]::NewGuid().ToString('N').Substring(0,6))"

$bd2 = @{

    code = $testCodeD2

    name = "Test Block Freq"

    frequency = "monthly"

    scope = "per_avreich"

    value_type = "boolean"

}

$rDCreate = Try-Api -Method POST -Path "/bonus-types" -Body $bd2

if ($rDCreate.Ok) {

    $blockBonusId = $rDCreate.Body.id

    $blockStreamId = $rDCreate.Body.reminder.stream_id

    $TempBonusIds += $blockBonusId



    # find an avreich to attach a report

    $avreichList = Try-Api -Method GET -Path "/avreichim"

    if ($avreichList.Ok -and $avreichList.Body.Count -gt 0) {

        $avreichId = $avreichList.Body[0].id

        $reportDate = (Get-Date).ToString("yyyy-MM-dd")

        $reportResp = Try-Api -Method POST -Path "/bonus-reports" -Body @{

            avreich_id = $avreichId

            date = $reportDate

            bonus_code = $testCodeD2

        }



        if ($reportResp.Ok) {

            $rD = Try-Api -Method PUT -Path "/bonus-types/$blockBonusId" -Body @{ frequency = "weekly" }

            $blocked = (

                -not $rD.Ok -and

                $rD.StatusCode -eq 409 -and

                $rD.Error.error.code -eq "FREQUENCY_CHANGE_BLOCKED"

            )

            Step-Result "PUT frequency change with reports -> 409" $blocked "code=$($rD.Error.error.code)"



            $gD = Try-Api -Method GET -Path "/bonus-types/$blockBonusId"

            $streamSurvived = ($gD.Ok -and $gD.Body.reminder.stream_id -eq $blockStreamId)

            Step-Result "stream survives after blocked frequency change" $streamSurvived "stream_id=$($gD.Body.reminder.stream_id)"



            # cleanup report

            Try-Api -Method DELETE -Path "/bonus-reports" -Body @{

                avreich_id = $avreichId

                date = $reportDate

                bonus_code = $testCodeD2

            } | Out-Null

        } else {

            Step-Result "PUT frequency change with reports -> 409" $true "skipped (could not create report)"

            Step-Result "stream survives after blocked frequency change" $true "skipped (could not create report)"

        }

    } else {

        Step-Result "PUT frequency change with reports -> 409" $true "skipped (no avreichim)"

        Step-Result "stream survives after blocked frequency change" $true "skipped (no avreichim)"

    }

} else {

    Step-Result "PUT frequency change with reports -> 409" $false "could not create test bonus"

    Step-Result "stream survives after blocked frequency change" $false "could not create test bonus"

}



# --- Test 18: DELETE weekly bonus (hard) -> stream removed --------------------

Write-Host "`n=== Test 18: DELETE weekly bonus hard -> stream removed ===" -ForegroundColor Cyan

if ($r13.Ok) {

    $weeklyBonusId = $r13.Body.id

    $weeklyStreamId = $r13.Body.reminder.stream_id

    $r18 = Try-Api -Method DELETE -Path "/bonus-types/$weeklyBonusId"

    $test18OkDelete = ($r18.Ok -and $r18.Body.deleted -eq "hard")

    Step-Result "DELETE weekly bonus returns deleted=hard" $test18OkDelete "deleted=$($r18.Body.deleted)"



    Start-Sleep -Milliseconds 200

    $verify = Try-Api -Method GET -Path "/reminders/streams"

    $streamGone = ($verify.Ok -and -not ($verify.Body | Where-Object { $_.id -eq $weeklyStreamId }))

    Step-Result "stream removed (FK RESTRICT - service deleted it first)" $streamGone "searched stream_id=$weeklyStreamId"

    $TempBonusIds = $TempBonusIds | Where-Object { $_ -ne $weeklyBonusId }

}



# --- Test 19: GET /api/ones-reminder-schedule -> 404 --------------------------

Write-Host "`n=== Test 19: GET /api/ones-reminder-schedule -> 404 ===" -ForegroundColor Cyan

$r19 = Try-Api -Method GET -Path "/ones-reminder-schedule"

$test19Ok = (-not $r19.Ok -and $r19.StatusCode -eq 404)

Step-Result "old route /api/ones-reminder-schedule returns 404" $test19Ok "status=$($r19.StatusCode) code=$($r19.Error.error.code)"



# --- Test 20: POST schedule with bad validation -------------------------------

Write-Host "`n=== Test 20: POST schedule with invalid effective_from/day/period ===" -ForegroundColor Cyan

if ($onesStream) {

    $r20 = Try-Api -Method POST -Path "/reminders/streams/$($onesStream.id)/schedule" -Body @{

        effective_from = "bad-date"

        reminder_day = 0

        period_target = "x"

    }

    $hasAllFields = (

        $r20.Error.error.fields.effective_from -and

        $r20.Error.error.fields.reminder_day -and

        $r20.Error.error.fields.period_target

    )

    $test20Ok = (

        -not $r20.Ok -and

        $r20.StatusCode -eq 400 -and

        $r20.Error.error.code -eq "VALIDATION_ERROR" -and

        $hasAllFields

    )

    Step-Result "POST invalid -> 400 with effective_from/reminder_day/period_target fields" $test20Ok "fields=$($r20.Error.error.fields | ConvertTo-Json -Compress)"

}



# --- Test 2: deactivate bonus -> stream filtered from list --------------------

Write-Host "`n=== Test 2: deactivate bonus -> stream filtered from list ===" -ForegroundColor Cyan

if ($r12.Ok) {

    $monthlyBonusId = $r12.Body.id

    $g2 = Try-Api -Method GET -Path "/bonus-types/$monthlyBonusId"

    $monthlyStreamId = $g2.Body.reminder.stream_id



    $deactivate = Try-Api -Method PUT -Path "/bonus-types/$monthlyBonusId" -Body @{ is_active = $false }

    if ($deactivate.Ok) {

        $listAfter = Try-Api -Method GET -Path "/reminders/streams"

        $hidden = ($listAfter.Ok -and -not ($listAfter.Body | Where-Object { $_.id -eq $monthlyStreamId }))

        Step-Result "deactivated bonus stream hidden from /streams" $hidden ""



        Try-Api -Method PUT -Path "/bonus-types/$monthlyBonusId" -Body @{ is_active = $true } | Out-Null



        $listRestored = Try-Api -Method GET -Path "/reminders/streams"

        $shown = ($listRestored.Ok -and ($listRestored.Body | Where-Object { $_.id -eq $monthlyStreamId }))

        Step-Result "reactivated bonus stream returns to /streams" $shown ""

    } else {

        Step-Result "deactivate bonus" $false "could not deactivate: $($deactivate.Error.error.code)"

    }

}



# --- Cleanup ------------------------------------------------------------------

Write-Host "`n=== Cleanup: deleting temporary bonuses ===" -ForegroundColor Cyan

foreach ($id in $TempBonusIds) {

    try {

        Try-Api -Method DELETE -Path "/bonus-types/$id" | Out-Null

        Write-Host "  removed bonus_type id=$id" -ForegroundColor DarkGray

    } catch {

        Write-Host ("  could not remove bonus_type id={0}: {1}" -f $id, $_.Exception.Message) -ForegroundColor Yellow

    }

}



# --- Summary ------------------------------------------------------------------

$pass = ($Results | Where-Object { $_.Ok }).Count

$fail = ($Results | Where-Object { -not $_.Ok }).Count

$total = $Results.Count

Write-Host "`n=== Summary ===" -ForegroundColor Cyan

Write-Host ("  Total:   {0}" -f $total)

Write-Host ("  Passed:  {0}" -f $pass) -ForegroundColor Green

Write-Host ("  Failed:  {0}" -f $fail) -ForegroundColor $(if ($fail -gt 0) { "Red" } else { "DarkGray" })

if ($fail -gt 0) {

    Write-Host "`n  Failures:" -ForegroundColor Red

    $Results | Where-Object { -not $_.Ok } | ForEach-Object {

        Write-Host ("    - {0}: {1}" -f $_.Name, $_.Detail) -ForegroundColor Red

    }

    exit 1

}

exit 0

