# Re:Fact (Re:팩트)

**An easy and fun waste-sorting game that helps protect the environment.**

Re:Fact is a web game that teaches correct waste separation, starting with paper cartons.
Team Re:Fact built it in the Tech for Impact Campus program (Hanyang University, Spring 2025) with **Refeely (리필리)**, a company that makes products in paper cartons.

▶️ **[Play the game](https://funny-pasca-8573bf.netlify.app/)** (best on a phone)

![Title menu, sorting round, preprocessing round, quiz round, and result screen](docs/screenshots.png)

## Problem

Only **13%** of paper cartons are recycled, compared with **86.8%** of all waste. The team found a barrier at each step of waste separation:

| Step | Barrier | Our answer |
|---|---|---|
| **Learn** | People don't know the right method or the value of recycling | A game that teaches how to separate waste |
| **Prepare** | Cleaning and flattening is a hassle, with little motivation | Points linked to Refeely, and QR codes on products |
| **Dispose** | Few collection points for items such as paper cartons | A link to a pickup service |

These barriers apply to many kinds of waste, not only paper cartons.

## How to play

Move each falling item over the right bin: glass, paper, paper carton, can/metal, or plastic. You have three hearts.

| Round type | What you do |
|---|---|
| **Sort** | Move the item with the arrow buttons or arrow keys |
| **Preprocess, then sort** | Tap the item marked `!`, then press the on-screen arrow buttons in the order shown to rinse, dry, or flatten it |
| **Two-choice quiz** | Choose general waste or food waste |
| **Special round** | At the end of level 3, follow how paper cartons are recycled |

There are three levels with 14 rounds in total.

### Points

1. Each round gives `100 × difficulty` (difficulty 1–3). The special round gives 500.
2. The level score is the sum of its rounds.
3. Final points = `level score × (60 s ÷ actual time)`. The game limits the time multiplier to 0.5–2.

## Implementation status

| Feature | Status |
|---|---|
| Three levels, all round types, scoring, How to Play | Done |
| Sign-up and login | Built, but not in use because the backend server is turned off |
| My Page (level and points) | Done, stored in the browser and reset on page reload |
| Links to Refeely and the Kakao Makers pickup service | Done |
| Collection book (도감) | Placeholder screen |
| Saving scores to the server | API only; the game does not call it yet |
| Spending points at Refeely Mall, bonus points from product QR codes | Proposed |

## Impact

In a user test with **49 players**:

- **75.5%** learned something new from the game.
- **77.6%** said it helped them change their behavior.
- Among players who were usually less active in environmental activities, **96.3%** said it helped them separate waste in daily life.

We also interviewed two players from the target groups: a parent and a middle school student.

**Three-year goal:** raise the paper carton recycling rate by 1 percentage point, from 13% to 14%.

| | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| Increase in recycling rate | 0.34%p | 0.68%p | 1.00%p |
| Recycling cost saved (vs. plastic) | ₩42M | ₩84M | ₩123M |
| Households reached | 30,000 | 60,000 | 90,000 |

<details>
<summary>How we estimated this</summary>

- 300 elementary schools (5% of about 6,000) × 100 practicing households each = 30,000 households a year
- About 8 kg of milk cartons per household a year × 30,000 = 240 tons, or 0.34% of the 70,000 tons produced
- Recycling cost: ₩360/kg for plastic − ₩185/kg for paper cartons = ₩175/kg saved

</details>

## Tech stack

| Part | Tools |
|---|---|
| Frontend | JavaScript, Phaser 3, hosted on Netlify |
| Backend | Python, FastAPI, SQLAlchemy, SQLite, bcrypt, JWT |
| Server | AWS Lightsail (Ubuntu), Gunicorn + Uvicorn, port 8000 (turned off) |

> **Note:** The project has ended and the backend server is turned off. The game runs without it and opens on the title menu.

## Run locally

**Backend** (Python 3.11 or later)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`, with Swagger UI at `/docs`. The SQLite file `test.db` is created on the first run.

On a server, set the `SECRET_KEY` environment variable. The default key is public and only for local use.

**Frontend** (in a second terminal)

```bash
cd frontend
python -m http.server 5500
```

Open `http://localhost:5500`. Local pages call `http://localhost:8000`; the deployed site calls `/api`, which `netlify.toml` forwards to the server.

To use sign-up and login, start the backend and move `LoginScene` to the top of the scene list in `frontend/js/main.js`.

### API

| Method | Path | Description |
|---|---|---|
| POST | `/signup` | Create a user |
| POST | `/login` | Check the password and return a JWT (valid for 60 minutes) |
| POST | `/update-score` | Add to a user's total score. It does not check the JWT yet |

## Project structure

```text
backend/
├── main.py              # FastAPI app
├── database.py          # SQLite connection and session
├── models.py            # User table
├── security.py          # Password hashing and JWT creation
├── domain/
│   ├── user_router.py   # API routes
│   └── user_schema.py   # Request models
├── test.sqbpro          # DB Browser for SQLite project
└── requirements.txt
frontend/
├── index.html           # Page and script loading order
├── netlify.toml         # /api proxy to the backend
├── assets/              # Fonts and images
└── js/
    ├── main.js          # Phaser setup and scene list
    ├── api.js           # Backend requests
    ├── data/gameData.js # Levels, items, and messages
    ├── LoginScene.js, LoginInputScene.js, SignupScene.js
    ├── BootScene.js     # Title menu
    ├── HowToPlayScene.js
    ├── GameScene.js     # Gameplay
    ├── ResultScene.js
    ├── MyPageScene.js, DexScene.js
    └── libraries/       # Phaser
```

To add an item or change a message, edit `frontend/js/data/gameData.js`.

## Team

| Name | Role | Major |
|---|---|---|
| Ho-won Lee (이호원) | PM | Electrical Engineering |
| Nam-ryeol Kim (김남렬) | Backend (early stage), frontend support | Future Mobility |
| Do-yeon Park (박도연) | Frontend lead | Mathematics |
| Seung-hwan Shim (심승환) | Backend | Future Mobility |
| Hee-jun Lee (이희준) | UI/UX, presentation | Economics & Finance, Social Innovation |

### My role (Do-yeon Park)

**Frontend lead**

- Led the development of the nine game screens in JavaScript and Phaser 3, including gameplay, results, and My Page.
- Turned the UI teammate's Figma designs into working screens, picking out and exporting the assets needed.
- Connected sign-up and login to the FastAPI server together with the backend developer.

With the whole team, I also worked on the idea, game details, impact estimates, and company meetings.

This repository is a fork of the team repository, [techforimpact-archive/TFI_CAMPUS_HANYANG_25Spring_REPACT](https://github.com/techforimpact-archive/TFI_CAMPUS_HANYANG_25Spring_REPACT).

## Sources

- Overall recycling rate: Ministry of Environment, waste generation and treatment statistics
- Paper carton recycling rate: Korea Resource Circulation Service Agency, 2023
- Recycling cost: Enforcement Decree of the Act on the Promotion of Saving and Recycling of Resources, Annex 6
- Milk consumption: Korea Milk Marketing Board

Figures and survey results are from the team's final presentation (June 2025).
