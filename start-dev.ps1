# Script para iniciar o servidor de desenvolvimento
# Este script resolve o problema do PowerShell que não aceita o operador '&&' 
# usado em comandos npm compostos

Write-Host "Iniciando servidor de desenvolvimento..." -ForegroundColor Cyan

# Navega para o diretório do projeto (se necessário)
Set-Location -Path $PSScriptRoot

# Executa o comando npm run dev
npm run dev

# Pausa para ver qualquer erro (opcional)
if ($LASTEXITCODE -ne 0) {
    Write-Host "O comando falhou com código de saída $LASTEXITCODE" -ForegroundColor Red
    Write-Host "Pressione qualquer tecla para continuar..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
} 