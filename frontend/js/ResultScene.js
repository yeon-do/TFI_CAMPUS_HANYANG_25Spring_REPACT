class ResultScene extends Phaser.Scene {
    constructor() {
        super('ResultScene');
    }

    init(data) {
        this.resultData = data || {};
    }
    preload() {
        this.load.image('btn_home', 'assets/images/homebutton.png');
        this.load.image('btn_next', 'assets/images/nextbutton.png');
        this.load.image('btn_env', 'assets/images/refeelybutton.png');
        this.load.image('line', 'assets/images/finalline.png');
    }

    create() {
        this.cameras.main.setBackgroundColor('#3cbb89');

        this.resultContainer = this.add.container(0, 0).setAlpha(0);

        const panel = this.add.rectangle(0, 0, 340, 600, 0x3cbb89, 1);
        this.resultContainer.add(panel);

        const title = this.add
            .text(60, 200, '게임 결과', {
                font: '48px "머니그라피"',
                fill: '#fff',
                align: 'left',
            })
            .setOrigin(0, 0);
        this.resultContainer.add(title);

        const subtitle = this.add
            .text(60, 260, '분리배출의 전문가네요!', {
                font: '24px "머니그라피"',
                fill: '#fff',
                align: 'center',
            })
            .setOrigin(0, 0);
        this.resultContainer.add(subtitle);

        const infoStartY = 332;
        const infoLineHeight = 40;
        const infoFont = '32px "머니그라피"';
        const infoColor = '#fff';

        const labels = ['레벨', '처리한 쓰레기', '환경 점수'];
        labels.forEach((label, i) => {
            this.resultContainer.add(
                this.add
                    .text(60, infoStartY + i * infoLineHeight, label, {
                        font: infoFont,
                        fill: infoColor,
                        align: 'left',
                    })
                    .setOrigin(0, 0),
            );
        });

        const values = [
            this.resultData.level,
            `${this.resultData.trashCount}개`,
            this.resultData.baseScore?.toLocaleString() ?? '',
        ];
        values.forEach((val, i) => {
            this.resultContainer.add(
                this.add
                    .text(380, infoStartY + i * infoLineHeight, val, {
                        font: infoFont,
                        fill: infoColor,
                        align: 'right',
                    })
                    .setOrigin(1, 0),
            );
        });

        const line = this.add
            .image(60, 457, 'line')
            .setOrigin(0, 0)
            .setInteractive()
            .setAlpha(1)
            .setDisplaySize(320, 2);
        this.resultContainer.add(line);

        const point = this.add
            .text(60, 468, '획득 포인트', {
                font: '32px "머니그라피"',
                fill: '#fff',
                align: 'left',
            })
            .setOrigin(0, 0);
        this.resultContainer.add(point);
        const pointvalue = this.add
            .text(380, 468, this.resultData.totalScore?.toLocaleString() ?? '', {
                font: '32px "머니그라피"',
                fill: '#fff',
                align: 'right',
            })
            .setOrigin(1, 0);
        this.resultContainer.add(pointvalue);

        const elapsedSec = this.resultData.elapsed || 0;
        const min = Math.floor(elapsedSec / 60);
        const sec = elapsedSec % 60;
        const elapsedStr = `${min}분 ${sec}초`;

        this.resultContainer.add(
            this.add
                .text(60, 508, `시간 스코어 x${this.resultData.timeBonus}  (${elapsedStr})`, {
                    font: '16px "머니그라피"',
                    fill: '#fff',
                    align: 'left',
                })
                .setOrigin(0, 0),
        );

        const homeBtnImg = this.add
            .image(46, 650, 'btn_home')
            .setOrigin(0, 0)
            .setInteractive()
            .setAlpha(1)
            .setDisplaySize(164, 40);
        this.resultContainer.add(homeBtnImg);

        const nextBtnImg = this.add
            .image(230, 650, 'btn_next')
            .setOrigin(0, 0)
            .setInteractive()
            .setAlpha(1)
            .setDisplaySize(164, 40);
        this.resultContainer.add(nextBtnImg);

        const envBtnImg = this.add
            .image(46, 555, 'btn_env')
            .setOrigin(0, 0)
            .setInteractive()
            .setAlpha(1)
            .setDisplaySize(348, 75);
        this.resultContainer.add(envBtnImg);

        this.tweens.add({
            targets: this.resultContainer,
            alpha: 1,
            duration: 700,
            ease: 'Power2',
        });

        envBtnImg.on('pointerdown', () => {
            window.open('https://refeely.com/', '_blank');
        });

        homeBtnImg.on('pointerdown', () => {
            this.fadeOutAndGoHome();
        });

        nextBtnImg.on('pointerdown', () => {
            this.fadeOutAndNextLevel();
        });
    }

    fadeOutAndGoHome() {
        const savedLevel = parseInt(localStorage.getItem('level') || '1', 10);
        if (this.resultData.level > savedLevel) {
            localStorage.setItem('level', this.resultData.level);
        }
        this.tweens.add({
            targets: this.resultContainer,
            alpha: 0,
            duration: 500,
            onComplete: () => {
                this.scene.start('BootScene');
            },
        });
    }

    fadeOutAndNextLevel() {
        const nextLevel = (this.resultData.level || 1) + 1;

        if (nextLevel > 3) {
            const popupBg = this.add.rectangle(220, 478, 300, 200, 0x000000, 0.8).setDepth(100);

            const popupText = this.add
                .text(220, 478, '다음 레벨은\n준비중입니다!', {
                    font: '24px "머니그라피"',
                    fill: '#ffffff',
                    align: 'center',
                })
                .setOrigin(0.5)
                .setDepth(101);

            this.time.delayedCall(2000, () => {
                popupBg.destroy();
                popupText.destroy();
            });

            return;
        }

        const savedLevel = parseInt(localStorage.getItem('level') || '1', 10);
        if (nextLevel > savedLevel) {
            localStorage.setItem('level', nextLevel);
        }

        this.tweens.add({
            targets: this.resultContainer,
            alpha: 0,
            duration: 500,
            onComplete: () => {
                this.scene.start('GameScene', {
                    level: nextLevel,
                    health: this.resultData.health,
                });
            },
        });
    }
}
