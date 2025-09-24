@echo off
echo Setting up Eduable Backend...
echo.

REM Create virtual environment
echo Creating virtual environment...
python -m venv venv

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Upgrade pip
echo Upgrading pip...
python -m pip install --upgrade pip

REM Install requirements
echo Installing requirements...
pip install -r requirements.txt

echo.
echo Setup complete!
echo.
echo To run the backend:
echo   1. Activate venv: venv\Scripts\activate
echo   2. Run server: python run.py
echo.
echo Don't forget to:
echo   1. Copy .env.example to .env
echo   2. Add your MongoDB URL and Google OAuth credentials
echo.