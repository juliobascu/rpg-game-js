@echo off
mkdir "f:\rpg game\UI\Frames" 2>nul
mkdir "f:\rpg game\UI\Slots" 2>nul
mkdir "f:\rpg game\UI\Bars" 2>nul
mkdir "f:\rpg game\UI\Icons" 2>nul
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\frame-panel-empty.jpg" "f:\rpg game\UI\Frames\panel.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\frame-banner.jpg" "f:\rpg game\UI\Frames\banner.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\frame-portrait.jpg" "f:\rpg game\UI\Frames\portrait.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\frame-minimap.jpg" "f:\rpg game\UI\Frames\minimap.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\slot-empty.jpg" "f:\rpg game\UI\Slots\slot.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\bar-track.jpg" "f:\rpg game\UI\Bars\track.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\bar-hp.jpg" "f:\rpg game\UI\Bars\hp.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\bar-mp.jpg" "f:\rpg game\UI\Bars\mp.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\bar-xp.jpg" "f:\rpg game\UI\Bars\xp.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\button-round.jpg" "f:\rpg game\UI\Buttons\attack.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\icon-potion.jpg" "f:\rpg game\UI\Icons\potion.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\icon-sword.jpg" "f:\rpg game\UI\Icons\sword.jpg"
copy /Y "C:\Users\Jawy\.cursor\projects\f-rpg-game\assets\icon-book.jpg" "f:\rpg game\UI\Icons\book.jpg"
echo.
echo Listo. Revisa las carpetas de UI.
pause
