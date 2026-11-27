@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Dang mo Studio Anh Thuong Hieu tai http://127.0.0.1:5180 ...
start "" http://127.0.0.1:5180
python -m http.server 5180 --bind 127.0.0.1
