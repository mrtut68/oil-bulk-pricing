# Publish Oil Bulk Pricing to GitHub Pages
# Run from PowerShell in this folder after: gh auth login

$ErrorActionPreference = "Stop"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

Set-Location $PSScriptRoot

gh auth status | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Not logged in to GitHub. Run: gh auth login" -ForegroundColor Yellow
    exit 1
}

$repoName = "oil-bulk-pricing"
$exists = gh repo view $repoName 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Creating GitHub repo: $repoName ..."
    gh repo create $repoName --public --source=. --remote=origin --push
} else {
    Write-Host "Repo exists. Pushing to origin ..."
    git push -u origin main
}

Write-Host ""
Write-Host "Enable GitHub Pages:" -ForegroundColor Cyan
Write-Host "  1. Open https://github.com/$(gh api user -q .login)/$repoName/settings/pages"
Write-Host "  2. Under Build and deployment, set Source to GitHub Actions"
Write-Host "  3. The workflow deploys automatically on push to main"
Write-Host ""
Write-Host "Site URL (after first deploy):"
Write-Host "  https://$(gh api user -q .login).github.io/$repoName/" -ForegroundColor Green
