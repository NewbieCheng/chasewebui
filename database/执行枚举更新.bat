@echo off
chcp 65001 >nul
echo ================================================
echo Chase 学习网 - 稀有度枚举更新工具
echo ================================================
echo.
echo 本工具将更新 heroes 表的 rarity 枚举类型
echo 新增稀有度：珍品(premium)、限定(limited)
echo.
echo ⚠️  警告：修改前请确保已备份数据库！
echo.
pause

echo.
echo 正在连接数据库...
echo.

mysql -u root -p Chase_user < update_rarity_enum.sql

if %errorlevel% equ 0 (
    echo.
    echo ✓ 枚举类型更新成功！
    echo.
    echo 新的稀有度等级：
    echo   - common    ^| 普通
    echo   - rare      ^| 稀有
    echo   - epic      ^| 史诗
    echo   - premium   ^| 珍品 ⭐新增
    echo   - legendary ^| 传说
    echo   - limited   ^| 限定 ⭐新增
    echo.
) else (
    echo.
    echo ✗ 更新失败，请检查错误信息
    echo.
)

pause

