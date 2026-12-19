<#
.SYNOPSIS
  Creates labels, milestones and the full Svelte issue hierarchy (epics, features, stories, tasks) from backlog/svelte/*.json.

.DESCRIPTION
  - Authenticate first with: gh auth login   (this script never handles tokens)
  - Every issue is assigned to the assignee in backlog/svelte/meta.json (gwinnem).
  - Children are linked to their parent with the GitHub sub-issues API: task -> story -> feature -> epic.
  - Resumable: created issues are recorded in scripts/.svelte-backlog-state.json. Re-running skips them.
  - Works in Windows PowerShell 5.1 and PowerShell 7.
  - Run it from the repo root (C:\gwinnem\keystone-dashboard-layout).

.PARAMETER ValidateOnly  Parse and check the backlog files, print counts, touch nothing.
.PARAMETER DryRun        Print what would be created, touch nothing.
.PARAMETER DelayMs       Pause between write calls to stay clear of secondary rate limits.
.PARAMETER Only          Limit to epic keys, for example -Only S01,S02.

.EXAMPLE
  .\scripts\Create-SvelteBacklog.ps1 -ValidateOnly
  .\scripts\Create-SvelteBacklog.ps1 -DryRun
  .\scripts\Create-SvelteBacklog.ps1
#>
[CmdletBinding()]
param(
    [switch]$ValidateOnly,
    [switch]$DryRun,
    [int]$DelayMs = 800,
    [string[]]$Only = @(),
    [string]$BacklogDir = (Join-Path $PSScriptRoot '..\backlog\svelte'),
    [string]$StatePath = (Join-Path $PSScriptRoot '.svelte-backlog-state.json')
)

Set-StrictMode -Version 2
$ErrorActionPreference = 'Stop'

function Get-Prop($obj, [string]$name) {
    if ($null -eq $obj) { return $null }
    $p = $obj.PSObject.Properties[$name]
    if ($null -eq $p) { return $null }
    return $p.Value
}

function Read-JsonFile([string]$path) {
    $text = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
    try { return $text | ConvertFrom-Json }
    catch { throw "Invalid JSON in ${path}: $($_.Exception.Message)" }
}

function As-Array($v) {
    if ($null -eq $v) { return ,@() }
    return ,@($v)
}

# ---------------------------------------------------------------- load and expand
$metaPath = Join-Path $BacklogDir 'meta.json'
$meta = Read-JsonFile $metaPath
$repo = $meta.repo
$assignee = $meta.assignee
$templates = $meta.taskTemplates

$epicFiles = @(Get-ChildItem -Path (Join-Path $BacklogDir 'epics') -Filter '*.json' | Sort-Object Name)
if ($epicFiles.Count -eq 0) { throw 'No epic files found.' }

$nodes = New-Object System.Collections.ArrayList
$index = @{}
$errors = New-Object System.Collections.ArrayList

function Add-Node($node) {
    if ($index.ContainsKey($node.Key)) { [void]$errors.Add("Duplicate key $($node.Key)"); return }
    $index[$node.Key] = $nodes.Count
    [void]$nodes.Add($node)
}

function Format-List([string]$heading, $items, [switch]$Checkbox) {
    $items = As-Array $items
    if ($items.Count -eq 0) { return '' }
    $lines = foreach ($i in $items) { if ($Checkbox) { "- [ ] $i" } else { "- $i" } }
    return "`n### $heading`n" + ($lines -join "`n") + "`n"
}

foreach ($file in $epicFiles) {
    if ($file.BaseName -notmatch '^([A-Z]\d+)') { [void]$errors.Add("Epic file name must start with a letter and number, for example S01: $($file.Name)"); continue }
    $ek = $Matches[1]
    if ($Only.Count -gt 0 -and ($Only -notcontains $ek)) { continue }
    $e = Read-JsonFile $file.FullName
    foreach ($req in 't', 'ms', 'features') {
        if ($null -eq (Get-Prop $e $req)) { [void]$errors.Add("$($file.Name): missing '$req'") }
    }
    if ($null -eq (Get-Prop $e 'features')) { continue }

    Add-Node ([pscustomobject]@{
        Key = $ek; Type = 'epic'; Title = $e.t; Parent = $null; Ms = $e.ms
        Labels = @('type:epic') + (As-Array (Get-Prop $e 'labels'))
        Deps = (As-Array (Get-Prop $e 'dep')); File = $file.Name
        Body = ((Get-Prop $e 'd') + "`n" + (Format-List 'Acceptance criteria' (Get-Prop $e 'ac') -Checkbox))
        Ref = @()
    })

    $fi = 0
    foreach ($f in (As-Array $e.features)) {
        $fi++
        $fk = "$ek-F$fi"
        Add-Node ([pscustomobject]@{
            Key = $fk; Type = 'feature'; Title = $f.t; Parent = $ek; Ms = $e.ms
            Labels = @('type:feature') + (As-Array (Get-Prop $e 'labels'))
            Deps = (As-Array (Get-Prop $f 'dep')); File = $file.Name
            Body = ((Get-Prop $f 'd') + "`n" + (Format-List 'Acceptance criteria' (Get-Prop $f 'ac') -Checkbox))
            Ref = @()
        })
        $si = 0
        foreach ($s in (As-Array (Get-Prop $f 'stories'))) {
            $si++
            $sk = "$fk-S$si"
            $refs = As-Array (Get-Prop $s 'ref')
            Add-Node ([pscustomobject]@{
                Key = $sk; Type = 'story'; Title = $s.t; Parent = $fk; Ms = $e.ms
                Labels = @('type:story') + (As-Array (Get-Prop $e 'labels'))
                Deps = @(); File = $file.Name
                Body = ("**$(Get-Prop $s 's')**`n" + (Format-List 'Acceptance criteria' (Get-Prop $s 'ac') -Checkbox) + (Format-List 'References' $refs))
                Ref = $refs
            })
            $tasks = Get-Prop $s 'tasks'
            $taskList = @()
            if ($tasks -is [string]) {
                $tpl = Get-Prop $templates $tasks
                if ($null -eq $tpl) { [void]$errors.Add("$sk uses unknown task template '$tasks'") }
                else { $taskList = @((As-Array $tpl) | ForEach-Object { $_.Replace('{story}', $s.t) }) }
            }
            else { $taskList = As-Array $tasks }
            $ti = 0
            foreach ($t in $taskList) {
                $ti++
                Add-Node ([pscustomobject]@{
                    Key = "$sk-T$ti"; Type = 'task'; Title = $t; Parent = $sk; Ms = $e.ms
                    Labels = @('type:task') + (As-Array (Get-Prop $e 'labels'))
                    Deps = @(); File = $file.Name
                    Body = "Part of story **$($s.t)**. Acceptance criteria are on the parent story."
                    Ref = @()
                })
            }
        }
    }
}

# ---------------------------------------------------------------- validate
$labelNames = @($meta.labels | ForEach-Object { $_.name })
$msKeys = @($meta.milestones | ForEach-Object { $_.key })
foreach ($n in $nodes) {
    if ($msKeys -notcontains $n.Ms) { [void]$errors.Add("$($n.Key): unknown milestone '$($n.Ms)'") }
    foreach ($l in $n.Labels) { if ($labelNames -notcontains $l) { [void]$errors.Add("$($n.Key): unknown label '$l'") } }
    if ([string]::IsNullOrWhiteSpace($n.Title)) { [void]$errors.Add("$($n.Key): empty title") }
    foreach ($d in $n.Deps) {
        if (-not $index.ContainsKey($d)) {
            if ($Only.Count -eq 0) { [void]$errors.Add("$($n.Key): dependency '$d' does not exist") }
        }
        elseif ($index[$d] -ge $index[$n.Key]) { [void]$errors.Add("$($n.Key): dependency '$d' must come earlier in the backlog") }
    }
}
if ($errors.Count -gt 0) {
    $errors | ForEach-Object { Write-Host "ERROR: $_" -ForegroundColor Red }
    throw "$($errors.Count) validation error(s)."
}

$counts = $nodes | Group-Object Type | ForEach-Object { "$($_.Count) $($_.Name)s" }
Write-Host "Backlog valid: $($counts -join ', ') ($($nodes.Count) issues) for $repo, assignee $assignee." -ForegroundColor Green
if ($ValidateOnly) { return }

if ($DryRun) {
    foreach ($n in $nodes) {
        $indent = switch ($n.Type) { 'epic' { '' } 'feature' { '  ' } 'story' { '    ' } default { '      ' } }
        Write-Host ("{0}[{1}] {2}  ({3})" -f $indent, $n.Key, $n.Title, $n.Ms)
    }
    return
}

# ---------------------------------------------------------------- gh helpers
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'GitHub CLI (gh) not found. Install it and run: gh auth login' }
& gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw 'Not authenticated. Run: gh auth login' }

function Invoke-Gh([string[]]$ghArgs, [string]$InputJson) {
    $tmp = $null
    $attempt = 0
    while ($true) {
        $attempt++
        $callArgs = $ghArgs
        if ($InputJson) {
            if (-not $tmp) {
                $tmp = [System.IO.Path]::GetTempFileName()
                [System.IO.File]::WriteAllText($tmp, $InputJson, (New-Object System.Text.UTF8Encoding($false)))
            }
            $callArgs = $ghArgs + @('--input', $tmp)
        }
        # Windows PowerShell 5.1 turns any stderr text from a native command into a terminating error under 'Stop'.
        $previousPreference = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try {
            $out = & gh @callArgs 2>&1
            $code = $LASTEXITCODE
        }
        finally { $ErrorActionPreference = $previousPreference }
        $text = ($out | ForEach-Object { "$_" }) -join "`n"
        if ($code -eq 0) {
            if ($tmp) { Remove-Item $tmp -ErrorAction SilentlyContinue }
            return $text
        }
        $limited = $text -match 'rate limit|secondary|abuse|HTTP 429|HTTP 403'
        if ($limited -and $attempt -le 5) {
            $wait = 90 * $attempt
            Write-Host "  Rate limited, waiting $wait s (attempt $attempt of 5)..." -ForegroundColor Yellow
            Start-Sleep -Seconds $wait
            continue
        }
        if ($tmp) { Remove-Item $tmp -ErrorAction SilentlyContinue }
        throw "gh $($ghArgs -join ' ') failed: $text"
    }
}

function Save-State($state) {
    $json = $state | ConvertTo-Json -Depth 6
    [System.IO.File]::WriteAllText($StatePath, $json, (New-Object System.Text.UTF8Encoding($false)))
}

# ---------------------------------------------------------------- state
$state = @{ repo = $repo; milestones = @{}; issues = @{} }
if (Test-Path $StatePath) {
    $loaded = Read-JsonFile $StatePath
    if ($loaded.repo -ne $repo) { throw "State file belongs to $($loaded.repo), not $repo. Delete $StatePath to start over." }
    foreach ($p in $loaded.milestones.PSObject.Properties) { $state.milestones[$p.Name] = [int]$p.Value }
    foreach ($p in $loaded.issues.PSObject.Properties) {
        $state.issues[$p.Name] = @{ number = [int]$p.Value.number; id = [int64]$p.Value.id; linked = [bool]$p.Value.linked }
    }
    Write-Host "Resuming: $($state.issues.Count) issue(s) already recorded."
}

# ---------------------------------------------------------------- labels
Write-Host 'Creating labels...'
foreach ($l in $meta.labels) {
    [void](Invoke-Gh @('label', 'create', $l.name, '--repo', $repo, '--color', $l.color, '--description', $l.description, '--force'))
}

# ---------------------------------------------------------------- milestones
Write-Host 'Creating milestones...'
$existing = (Invoke-Gh @('api', "repos/$repo/milestones?state=all&per_page=100", '--method', 'GET')) | ConvertFrom-Json
foreach ($m in $meta.milestones) {
    if ($state.milestones.ContainsKey($m.key)) { continue }
    $found = @($existing | Where-Object { $_.title -eq $m.title }) | Select-Object -First 1
    if ($found) { $state.milestones[$m.key] = [int]$found.number }
    else {
        $body = @{ title = $m.title; description = $m.description } | ConvertTo-Json
        $created = (Invoke-Gh @('api', "repos/$repo/milestones", '--method', 'POST') $body) | ConvertFrom-Json
        $state.milestones[$m.key] = [int]$created.number
        Start-Sleep -Milliseconds $DelayMs
    }
}
Save-State $state

# ---------------------------------------------------------------- titles
function Get-IssueTitle($n) {
    $title = '[{0}] {1}' -f $n.Key, $n.Title
    if ($title.Length -gt 250) { $title = $title.Substring(0, 247) + '...' }
    return $title
}

# ---------------------------------------------------------------- issues
Write-Host "Creating $($nodes.Count) issues (this takes a while; safe to stop and re-run)..."
$done = 0
foreach ($n in $nodes) {
    $done++
    if (-not $state.issues.ContainsKey($n.Key)) {
        $deps = ''
        if ($n.Deps.Count -gt 0) {
            $refs = foreach ($d in $n.Deps) { if ($state.issues.ContainsKey($d)) { "#$($state.issues[$d].number)" } else { $d } }
            $deps = "`n### Depends on`n" + (($refs | ForEach-Object { "- $_" }) -join "`n") + "`n"
        }
        $body = $n.Body + $deps + "`n<!-- backlog-key: svelte/$($n.Key) -->"
        $payload = [ordered]@{
            title     = (Get-IssueTitle $n)
            body      = $body
            assignees = @($assignee)
            labels    = @($n.Labels)
            milestone = $state.milestones[$n.Ms]
        }
        $json = ConvertTo-Json -InputObject $payload -Depth 5
        $created = (Invoke-Gh @('api', "repos/$repo/issues", '--method', 'POST') $json) | ConvertFrom-Json
        $state.issues[$n.Key] = @{ number = [int]$created.number; id = [int64]$created.id; linked = $false }
        Save-State $state
        Write-Host ("  {0}/{1} #{2} [{3}] {4}" -f $done, $nodes.Count, $created.number, $n.Key, $n.Title)
        Start-Sleep -Milliseconds $DelayMs
    }

    $rec = $state.issues[$n.Key]
    if ($n.Parent -and -not $rec.linked) {
        $parentRec = $state.issues[$n.Parent]
        $link = [ordered]@{ sub_issue_id = [int64]$rec.id }
        $json = ConvertTo-Json -InputObject $link
        try {
            [void](Invoke-Gh @('api', "repos/$repo/issues/$($parentRec.number)/sub_issues", '--method', 'POST') $json)
        }
        catch {
            # A re-run after an interrupted save: GitHub answers 422 when the link already exists.
            if ($_.Exception.Message -notmatch 'HTTP 422|already') { throw }
        }
        $rec.linked = $true
        Save-State $state
        Start-Sleep -Milliseconds $DelayMs
    }
}

Write-Host "Done. $($state.issues.Count) issues in $repo. Open: https://github.com/$repo/issues?q=label%3Aframework%3Asvelte" -ForegroundColor Green
