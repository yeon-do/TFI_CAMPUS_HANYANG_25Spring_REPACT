class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        // NOTE: Phaser builds every scene on page load, so this resets the login and progress on each visit.
        localStorage.clear();
        sessionStorage.clear();

        this.AVERAGE_LEVEL_TIME = 60 * 1000;
        this.ANIMATION_TIMING = {
            BLINK_DURATION: 150,
            BLINK_COUNT: 3,
            FADE_OUT_DURATION: 1000,
            NEXT_ROUND_DELAY: 2500,
        };
        this.fastFallMultiplier = 4;
        this.keyboardMoveDelay = 150;
        this.lastTouchTime = 0;

        this.levelRounds = LEVEL_ROUNDS;
        this.wasteRulesData = WASTE_ITEMS;
        this.specialData = SPECIAL_ROUND;
        this.binKeys = BIN_KEYS;
        this.binNames = BIN_NAMES;
    }

    preload() {
        const images = {
            panel_img: 'mainA',
            type3_panel_img: 'mainC',
            message_area_img: 'message_board',
            heart_full_img: 'heart_full',
            heart_empty_img: 'heart_empty',
            back_button_img: 'back',
            menu_button_img: 'menu',
            lane_line_img: 'type1_line',
            green_line_img: 'right_line',
            red_line_img: 'false_line',
            retry_button: 'retry_button',
            round_black_img: 'round_black',
            round_gray_img: 'round_gray',
            round_connected_img: 'round_connected',
            warning_slide_img: 'warning_animation',
            popup_bg_img: 'popup_bg',
            special_warning_slide_img: 'special_warning_slide_img',
        };
        Object.entries(images).forEach(([key, file]) => this.load.image(key, `assets/images/${file}.png`));

        ['left', 'down', 'right'].forEach((direction) => {
            this.load.image(`button_${direction}_img`, `assets/images/button_${direction}.png`);
            this.load.image(`${direction}_key_img`, `assets/images/cd_button_${direction}.png`);
            this.load.image(`${direction}_key_dim_img`, `assets/images/${direction}_key_dim.png`);
        });

        this.binKeys.forEach((key) => {
            this.load.image(`${key}_img`, `assets/images/${key}.png`);
            this.load.image(`${key}_open_img`, `assets/images/${key}_open.png`);
        });

        this.specialData.steps.forEach(({ imageKey }) => {
            this.load.image(imageKey, `assets/images/${imageKey}.png`);
        });

        this.wasteRulesData.forEach((item) => this.loadItemImages(item));
    }

    loadItemImages({ id, type, preprocessingSteps }) {
        const load = (suffix) => this.load.image(`${id}${suffix}_img`, `assets/item/${id}${suffix}.png`);

        if (type !== 2) {
            load('');
            load('_black');
            return;
        }

        load('_warning');
        load('_preprocessed');
        // step1 is the starting image, then one more image per step
        for (let i = 1; i <= preprocessingSteps.length + 1; i++) {
            load(`_step${i}`);
        }
    }

    // Phaser reuses the scene instance, so all per-play state is reset here.
    init(data) {
        this.level = data.level || parseInt(localStorage.getItem('level') || '1', 10);
        this.health = typeof data.health === 'number' ? data.health : 3;
        this.score = 0;
        this.currentRound = 1;
        this.levelStartTime = 0;

        // Falling item
        this.currentGameType = 1;
        this.currentTrashItemGraphic = null;
        this.currentTrashItemData = null;
        this.currentLaneIndex = 0;
        this.currentOpenBinIndex = -1;
        this.fallCount = 0;
        this.lastFallTime = 0;
        this.isFalling = false;
        this.isProcessingResult = false;

        // Input
        this.cursors = null;
        this.canClick = true;
        this.moveLeft = false;
        this.moveRight = false;
        this.moveDownFast = false;
        this.lastKeyboardMoveTime = 0;

        // Preprocessing mini game and special round
        this.preprocessingSteps = [];
        this.commandKeyImages = [];
        this.messageCommandImages = [];
        this.messageTexts = [];
        this.specialStepInputEnabled = false;

        // Display objects
        this.uiContainers = {};
        this.commandButtons = {};
        this.laneCenterXPositions = [];
        this.binImages = [];
        this.binXPositions = [];
        this.binNameTexts = [];
        this.heartGraphics = [];
        this.roundGraphics = [];
        this.topUI = [];
        this.itemNameText = null;
        this.touchText = null;
        this.warningSlide = null;
        this.preprocessingPopupBg = null;
        this.preprocessingItemImage = null;
        this.incorrectPopupBg = null;
        this.retryButton = null;
    }

    getRoundData() {
        return this.levelRounds[this.level] || [];
    }

    create() {
        this.cameras.main.setBackgroundColor('#3cbb89');
        this.createUIContainers();
        this.createCommonUI();
        this.createType1UI();
        this.createType3UI();
        this.cursors = this.input.keyboard.createCursorKeys();
        this.resetGameState();

        const { width, height } = this.sys.game.canvas;
        const overlay = this.add.rectangle(0, 0, width, height, 0x3cbb89).setOrigin(0, 0).setDepth(100);

        this.tweens.add({
            targets: overlay,
            alpha: 0,
            duration: 200,
            onComplete: () => {
                overlay.destroy();
                this.isFalling = true;
                this.lastFallTime = this.game.getTime();
            },
        });
    }

    createUIContainers() {
        this.uiContainers.common = this.add.container();
        this.uiContainers.type1 = this.add.container().setVisible(false);
        this.uiContainers.type3 = this.add.container().setVisible(false);
    }

    createCommonUI() {
        const { width } = this.sys.game.canvas;
        const common = this.uiContainers.common;

        this.mainPanelImage = this.add.image(width / 2, 402.5, 'panel_img').setDisplaySize(330, 445);
        this.messageAreaGraphic = this.add
            .image(width / 2, 692.5, 'message_area_img')
            .setDisplaySize(330, 105);
        this.messageTextObject = this.add.text(80, 663, '', {
            font: '16px "머니그라피"',
            fill: '#303030',
            align: 'left',
            wordWrap: { width: 310 },
            letterSpacing: 0,
            lineSpacing: 16,
        });
        common.add([this.mainPanelImage, this.messageAreaGraphic, this.messageTextObject]);

        const backButton = this.add
            .image(80, 120, 'back_button_img')
            .setDisplaySize(29, 33)
            .setInteractive()
            .setOrigin(0, 0)
            .on('pointerdown', () => this.handleBackButton());
        const menuButton = this.add
            .image(330, 120, 'menu_button_img')
            .setDisplaySize(30, 33)
            .setInteractive()
            .setOrigin(0, 0)
            .on('pointerdown', () => this.handleMenuButton());
        common.add([backButton, menuButton]);

        this.topUI = [backButton, menuButton];
        this.levelText = this.createStatText(width * 0.35, '레벨');
        this.scoreText = this.createStatText(width * 0.5, '환경 점수');
        this.difficultyText = this.createStatText(width * 0.65, '난이도');

        this.createRoundsUI();
        this.createHeartsUI();
        this.createCommandButtons();
    }

    createStatText(x, label) {
        const style = { fill: '#FFFFFF', align: 'center' };
        const labelText = this.add
            .text(x, 115, label, { ...style, font: '12px 머니그라피' })
            .setOrigin(0.5, 0);
        const valueText = this.add.text(x, 132, '', { ...style, font: '20px 머니그라피' }).setOrigin(0.5, 0);
        this.uiContainers.common.add([labelText, valueText]);
        this.topUI.push(labelText, valueText);
        return valueText;
    }

    displayItemName(itemData) {
        const { width } = this.sys.game.canvas;

        if (this.itemNameText) {
            this.itemNameText.destroy();
        }

        let itemName = itemData.name;
        if (itemData.type === 2) {
            // "?" marks an item that still needs preprocessing
            itemName = this.isItemPreprocessed() ? itemData.preprocessedName : `${itemData.name}?`;
        }

        this.itemNameText = this.add
            .text(width / 2, 210, itemName, {
                font: '24px "머니그라피"',
                fill: '#FFFFFF',
                align: 'center',
                letterSpacing: 5,
            })
            .setOrigin(0.5)
            .setDepth(15);
        this.uiContainers.common.add(this.itemNameText);
    }

    isItemPreprocessed() {
        return this.currentTrashItemGraphic.texture.key.includes('_preprocessed');
    }

    handleBackButton() {
        this.scene.start('BootScene', { skipAnimation: true });
    }

    handleMenuButton() {
        alert('메뉴 기능은 준비 중입니다.');
    }

    createHeartsUI() {
        for (let i = 0; i < 3; i++) {
            const heartImg = this.add
                .image(285 + i * 27, 260, 'heart_full_img')
                .setDisplaySize(21, 18)
                .setOrigin(0, 0);
            this.heartGraphics.push(heartImg);
            this.uiContainers.common.add(heartImg);
        }
    }

    createRoundsUI() {
        this.getRoundData().forEach((_, i) => {
            const roundImg = this.add
                .image(80 + i * 20, 260, i === 0 ? 'round_black_img' : 'round_gray_img')
                .setDisplaySize(15, 15)
                .setOrigin(0, 0);
            this.roundGraphics.push(roundImg);
            this.uiContainers.common.add(roundImg);
        });
    }

    createType1UI() {
        this.createBinsUI();
        this.laneIndicatorLine = this.add.image(0, 0, 'lane_line_img').setDepth(1).setVisible(false);
        this.uiContainers.type1.add(this.laneIndicatorLine);
    }

    createBinsUI() {
        const binWidth = 50;
        const binSpacing = 10;
        const binY = 581;

        this.binKeys.forEach((key, index) => {
            const binX = 75 + index * (binWidth + binSpacing);
            const binImg = this.add
                .image(binX, binY, `${key}_img`)
                .setDisplaySize(binWidth, 34)
                .setOrigin(0, 0)
                .setDepth(5);
            const nameText = this.add
                .text(binX + binWidth / 2, binY - 16, this.binNames[index], {
                    font: '14px 머니그라피',
                    fill: '#303030',
                    align: 'center',
                })
                .setOrigin(0.5, 1);

            this.binImages.push(binImg);
            this.binXPositions.push(binX);
            this.binNameTexts.push(nameText);
            this.uiContainers.type1.add([binImg, nameText]);
        });
    }

    createCommandButtons() {
        const buttonPositions = { left: 70, down: 180, right: 290 };

        Object.entries(buttonPositions).forEach(([direction, x]) => {
            const button = this.add
                .image(x, 760, `button_${direction}_img`)
                .setDisplaySize(80, 85)
                .setOrigin(0, 0)
                .setInteractive();
            this.setupCommandButton(button, direction);
            this.commandButtons[direction] = button;
            this.uiContainers.common.add(button);
        });
    }

    setupCommandButton(button, direction) {
        let isLocked = false;

        button.on('pointerdown', () => {
            if (isLocked) return;

            const isPreprocessing = this.isProcessingResult && this.currentGameType === 2;
            if (!isPreprocessing && !this.specialStepInputEnabled) {
                this.setDirectionPressed(direction, true);
                return;
            }

            if (!this.canClick || !this.checkTouchDelay()) return;

            // Ignore repeated taps while the command animation plays
            isLocked = true;
            if (isPreprocessing) {
                this.handlePreprocessingCommand(direction);
            } else {
                this.processSpecialCommandInput(direction);
            }
            this.disableClickTemporarily();
            this.time.delayedCall(300, () => {
                isLocked = false;
            });
        });

        const release = () => this.setDirectionPressed(direction, false);
        button.on('pointerup', release);
        button.on('pointerout', release);
    }

    checkTouchDelay() {
        const currentTime = Date.now();
        if (currentTime - this.lastTouchTime < 100) {
            return false;
        }
        this.lastTouchTime = currentTime;
        return true;
    }

    disableClickTemporarily() {
        this.canClick = false;
        this.time.delayedCall(100, () => {
            this.canClick = true;
        });
    }

    createType3UI() {
        const style = {
            font: '20px 머니그라피',
            fill: '#000000',
            align: 'center',
            fontStyle: 'bold',
        };

        this.type3LeftText = this.add.text(94, 570, '일반쓰레기', style).setOrigin(0, 0).setDepth(10);
        this.type3RightText = this.add.text(245, 570, '음식물쓰레기', style).setOrigin(0, 0).setDepth(10);
        this.uiContainers.type3.add([this.type3LeftText, this.type3RightText]);
    }

    setDirectionPressed(direction, isPressed) {
        if (direction === 'left') this.moveLeft = isPressed;
        if (direction === 'down') this.moveDownFast = isPressed;
        if (direction === 'right') this.moveRight = isPressed;
    }

    update(time) {
        if (this.currentGameType === 3) {
            this.updateType3(time);
        } else {
            this.updateType1(time);
        }
    }

    updateType1(time) {
        if (!this.currentTrashItemGraphic || !this.isFalling || this.isProcessingResult) return;

        const item = this.currentTrashItemGraphic;
        const isPreprocessed = this.isItemPreprocessed();
        if (!this.lastFallTime) {
            this.lastFallTime = time;
        }

        let fallInterval = 710;
        if (this.cursors.down.isDown || this.moveDownFast) {
            fallInterval = fallInterval / this.fastFallMultiplier;
        }

        if (time - this.lastFallTime >= fallInterval) {
            item.y += 20;
            this.lastFallTime = time;
            this.fallCount++;

            if (this.currentGameType === 2 && this.fallCount === 1) {
                this.createTouchText();
            }
            if (this.touchText) {
                this.touchText.y = item.y - 2;
            }
        }

        const isLeft = this.cursors.left.isDown || this.moveLeft;
        const isRight = this.cursors.right.isDown || this.moveRight;
        if (isLeft || isRight) {
            if (time - this.lastKeyboardMoveTime > this.keyboardMoveDelay) {
                this.moveLaneHorizontal(isLeft ? -1 : 1);
                this.lastKeyboardMoveTime = time;
            }
        } else {
            this.lastKeyboardMoveTime = time - this.keyboardMoveDelay;
        }

        const collisionY = 535;
        const itemHeight = isPreprocessed ? 60 : item.height;
        if (item.y + itemHeight < collisionY) return;

        this.isFalling = false;
        item.y = collisionY - itemHeight;

        if (this.currentGameType === 2) {
            // Not sortable yet: blink until the player taps the item
            this.touchText.y = item.y - 2;
            this.messageTextObject.setText(item.itemData.messageWarning);
            this.tweens.add({
                targets: [item, this.touchText],
                alpha: 0.6,
                yoyo: true,
                duration: 500,
                repeat: -1,
            });
        } else {
            this.isProcessingResult = true;
            this.triggerResultState(this.currentLaneIndex);
        }
    }

    createTouchText() {
        const item = this.currentTrashItemGraphic;
        this.touchText = this.add
            .text(item.x + item.displayWidth / 2, item.y - 2, '터 치!', {
                font: '16px 머니그라피',
                fill: '#E2250E',
                stroke: '#FFFFFF',
                strokeThickness: 2,
                align: 'center',
            })
            .setOrigin(0.5, 1)
            .setDepth(11);
    }

    updateType3(time) {
        if (!this.currentTrashItemGraphic || !this.isFalling) return;

        if (!this.lastFallTime) {
            this.lastFallTime = time;
        }

        let fallInterval = 700;
        if (this.cursors.down.isDown || this.moveDownFast) {
            fallInterval = fallInterval / this.fastFallMultiplier;
        }

        if (time - this.lastFallTime >= fallInterval) {
            this.currentTrashItemGraphic.y += 20;
            this.lastFallTime = time;
        }

        const isLeft = this.cursors.left.isDown || this.moveLeft;
        const isRight = this.cursors.right.isDown || this.moveRight;
        if (isLeft || isRight) {
            const newLaneIndex = isLeft ? 0 : 1;
            if (
                time - this.lastKeyboardMoveTime > this.keyboardMoveDelay &&
                this.currentLaneIndex !== newLaneIndex
            ) {
                this.currentLaneIndex = newLaneIndex;
                this.currentTrashItemGraphic.x = newLaneIndex === 0 ? 110 : 270;
                this.lastKeyboardMoveTime = time;
            }
        } else {
            this.lastKeyboardMoveTime = time - this.keyboardMoveDelay;
        }

        const panelBottom = 535;
        if (this.currentTrashItemGraphic.y + this.currentTrashItemGraphic.height >= panelBottom) {
            this.isFalling = false;
            this.isProcessingResult = true;
            this.currentTrashItemGraphic.y = panelBottom - this.currentTrashItemGraphic.height;
            this.triggerResultState(this.currentLaneIndex);
        }
    }

    switchGameTypeUI(gameType) {
        // Type 2 items use the same bins as type 1
        this.uiContainers.type1.setVisible(gameType !== 3);
        this.uiContainers.type3.setVisible(gameType === 3);
    }

    spawnWasteItem() {
        this.currentLaneIndex = 2;
        this.currentOpenBinIndex = -1;
        this.resetAllBins();
        this.cleanupType3UI();

        const roundData = this.getRoundData().find((round) => round.round === this.currentRound);
        const itemData = roundData && this.wasteRulesData.find((item) => item.id === roundData.itemId);
        if (!itemData) {
            console.error('No item data for round:', this.level, this.currentRound);
            return;
        }

        this.updateBinVisuals(this.currentLaneIndex);
        this.difficultyText.setText(`${itemData.difficulty}`);

        this.currentTrashItemData = itemData;
        this.currentGameType = itemData.type;
        this.updateMainPanelForGameType(this.currentGameType);

        if (this.currentGameType === 1) {
            this.spawnType1Item(itemData);
        } else if (this.currentGameType === 2) {
            this.spawnType2Item(itemData);
        } else if (this.currentGameType === 3) {
            this.spawnType3Item(itemData);
        }
    }

    updateMainPanelForGameType(gameType) {
        const isQuiz = gameType === 3;
        this.mainPanelImage.setTexture(isQuiz ? 'type3_panel_img' : 'panel_img');
        this.binImages.forEach((bin) => bin.setVisible(!isQuiz));
        this.binNameTexts.forEach((text) => text.setVisible(!isQuiz));
        if (isQuiz) {
            this.laneIndicatorLine.setVisible(false);
        }
    }

    dropItemInCenterLane(itemData, textureKey) {
        this.currentLaneIndex = 2;
        this.laneCenterXPositions = this.binKeys.map((_, i) => 70 + i * 60);

        this.currentTrashItemGraphic = this.add
            .image(this.laneCenterXPositions[this.currentLaneIndex], 300, textureKey)
            .setDisplaySize(60, 60)
            .setOrigin(0, 0)
            .setDepth(10);
        this.currentTrashItemGraphic.itemData = itemData;

        this.displayItemName(itemData);
        this.isFalling = true;
        this.isProcessingResult = false;
        this.lastFallTime = this.game.getTime();
        this.updateBinVisuals(this.currentLaneIndex);
    }

    spawnType1Item(itemData) {
        this.dropItemInCenterLane(itemData, `${itemData.id}_img`);
        this.messageTextObject.setText(itemData.messageInitial);
    }

    spawnType2Item(itemData) {
        this.fallCount = 0;
        this.dropItemInCenterLane(itemData, `${itemData.id}_warning_img`);
        this.currentTrashItemGraphic.setInteractive().on('pointerdown', this.onType2ItemClick, this);
        this.messageTextObject.setText(itemData.messageInitial);
    }

    spawnType3Item(itemData) {
        this.uiContainers.type3.setVisible(true);

        this.currentTrashItemGraphic = this.add
            .image(110, 300, `${itemData.id}_img`)
            .setDisplaySize(60, 60)
            .setOrigin(0, 0)
            .setDepth(10);
        this.currentTrashItemGraphic.itemData = itemData;
        this.currentLaneIndex = 0;

        this.messageTextObject.setText(itemData.quizQuestion);
        this.type3LeftText.setText(itemData.quizOptions.left).setVisible(true);
        this.type3RightText.setText(itemData.quizOptions.right).setVisible(true);
        this.displayItemName(itemData);

        this.isFalling = true;
        this.lastFallTime = this.game.getTime();
    }

    cleanupType3UI() {
        this.type3LeftText.setVisible(false);
        this.type3RightText.setVisible(false);
        this.binNameTexts.forEach((text) => text.setVisible(true));
        this.binImages.forEach((bin) => bin.setVisible(true));
    }

    createPopupBackground() {
        return this.add
            .image(60, 240, 'popup_bg_img')
            .setDisplaySize(320, 375)
            .setOrigin(0, 0)
            .setAlpha(0)
            .setDepth(25);
    }

    showPreprocessingPopup() {
        this.preprocessingPopupBg = this.createPopupBackground();
        this.messageTextObject.setText(this.currentTrashItemData.messageWarning);

        this.tweens.add({
            targets: this.preprocessingPopupBg,
            alpha: 1,
            duration: 1000,
            ease: 'Linear',
            onComplete: () => this.showWarningSlideAnimation(),
        });
    }

    onType2ItemClick() {
        if (this.currentGameType !== 2 || this.isProcessingResult) return;

        this.tweens.killTweensOf(this.currentTrashItemGraphic);

        if (this.touchText) {
            this.tweens.killTweensOf(this.touchText);
            this.touchText.destroy();
            this.touchText = null;
        }
        this.currentTrashItemGraphic.alpha = 1;

        this.isFalling = false;

        this.isProcessingResult = true;
        this.showPreprocessingPopup();
    }

    showWarningSlideAnimation() {
        const { width } = this.sys.game.canvas;

        this.warningSlide = this.add
            .image(width + 700, 167, 'warning_slide_img')
            .setOrigin(0, 0)
            .setDepth(26);

        this.warningSlide.setDisplaySize(1417, 556);

        this.tweens.add({
            targets: this.warningSlide,
            x: -448,
            duration: 2000,
            ease: 'Power2',
            onComplete: () => {
                this.startPreprocessingMiniGame();
            },
        });
    }

    startPreprocessingMiniGame() {
        const { id, preprocessingSteps } = this.currentTrashItemData;

        this.preprocessingItemImage = this.add
            .image(80, 400, `${id}_step1_img`)
            .setDisplaySize(120, 120)
            .setOrigin(0, 0)
            .setDepth(26);

        this.preprocessingSteps = preprocessingSteps;
        this.clearMessageBoard();
        this.setupCommandKeys();
        this.messageTextObject
            .setText('분리수거가 가능하게 바꿔보자!\n화면에 맞는 커맨드를 입력해봐')
            .setVisible(true);
    }

    commandKeyTexture(action, isActive = true) {
        return `${action}_key_${isActive ? 'img' : 'dim_img'}`;
    }

    setupCommandKeys() {
        const commands = this.preprocessingSteps.flatMap((step, stepIndex) =>
            step.commands.map(({ action }) => ({ stepIndex, action, text: step.text })),
        );

        this.commandKeyImages = commands.map((command, i) => {
            const active = i === 0;
            const image = this.add
                .image(240 + i * 24, 440, this.commandKeyTexture(command.action, active))
                .setDisplaySize(40, 43)
                .setOrigin(0, 0)
                .setDepth(26 + (commands.length - i));
            return { ...command, image, active };
        });
    }

    updateMessageWithCommand() {
        this.messageTextObject.setVisible(false);
        this.clearMessageBoard();

        this.layoutCommandSteps().forEach((line, lineIndex) => {
            const y = 665 + lineIndex * 32;
            let x = 87;

            line.forEach((commands) => {
                const isDone = commands.every((command) => !command.image);
                const isActiveSingle = commands.length === 1 && commands[0].active;

                commands.forEach((command) => {
                    const isLit = !command.image || command.active;
                    const keyImage = this.add
                        .image(x, y, this.commandKeyTexture(command.action, isLit))
                        .setDisplaySize(20, 20)
                        .setOrigin(0, 0)
                        .setDepth(20);
                    this.messageCommandImages.push(keyImage);
                    x += 20;
                });

                const stepText = this.add
                    .text(x, y, commands[0].text, {
                        font: '16px 머니그라피',
                        fill: isDone || isActiveSingle ? '#303030' : '#C8C8C8',
                    })
                    .setDepth(20);
                this.messageTexts.push(stepText);
                x += stepText.width + 10;
            });
        });
    }

    // Splits the started steps into at most two lines; when they overflow, starts over from the newest step.
    layoutCommandSteps() {
        const maxWidth = 310;
        const maxLines = 2;
        const measureText = this.add.text(0, 0, '', { font: '16px 머니그라피' }).setVisible(false);
        let lines = [[]];
        let lineWidth = 0;

        this.preprocessingSteps.forEach((step, stepIndex) => {
            const commands = this.commandKeyImages.filter((key) => key.stepIndex === stepIndex);
            const isStarted = commands.some((key) => key.active || !key.image);
            if (!isStarted) return;

            const stepWidth = commands.length * 20 + measureText.setText(step.text).width + 10;
            if (lineWidth + stepWidth > maxWidth) {
                lines = lines.length >= maxLines ? [[]] : [...lines, []];
                lineWidth = 0;
            }
            lines[lines.length - 1].push(commands);
            lineWidth += stepWidth;
        });

        measureText.destroy();
        return lines;
    }

    handlePreprocessingCommand(action) {
        const keys = this.commandKeyImages;
        const currentIndex = keys.findIndex((key) => key.active);
        if (currentIndex === -1) return;

        const currentKey = keys[currentIndex];
        if (currentKey.action !== action) {
            this.tweens.add({
                targets: currentKey.image,
                x: currentKey.image.x + 5,
                duration: 50,
                yoyo: true,
                repeat: 3,
            });
            return;
        }

        const isFirstOfStep = currentIndex === 0 || keys[currentIndex - 1].stepIndex !== currentKey.stepIndex;
        if (isFirstOfStep) {
            this.updateItemImage(currentKey.stepIndex + 2);
        }
        this.updateMessageWithCommand();

        this.tweens.add({
            targets: currentKey.image,
            y: currentKey.image.y - 50,
            alpha: 0,
            duration: 300,
            onComplete: () => this.advanceCommandKey(currentIndex),
        });
    }

    advanceCommandKey(currentIndex) {
        const currentKey = this.commandKeyImages[currentIndex];
        const nextKey = this.commandKeyImages[currentIndex + 1];

        currentKey.image.destroy();
        currentKey.image = null;
        currentKey.active = false;

        this.commandKeyImages.slice(currentIndex + 1).forEach((key, i) => {
            this.tweens.add({ targets: key.image, x: 240 + i * 24, duration: 300 });
        });

        const isStepDone = !nextKey || nextKey.stepIndex !== currentKey.stepIndex;
        if (isStepDone) {
            this.updateMessageWithCommand();
        }

        if (!nextKey) {
            this.time.delayedCall(1500, () => this.startCompletionSequence());
            return;
        }

        nextKey.active = true;
        nextKey.image.setTexture(this.commandKeyTexture(nextKey.action)).setDisplaySize(40, 43);
    }

    updateItemImage(stepNumber) {
        const stepImageKey = `${this.currentTrashItemData.id}_step${stepNumber}_img`;
        this.preprocessingItemImage.setTexture(stepImageKey).setDisplaySize(120, 120);
    }

    startCompletionSequence() {
        this.clearMessageBoard();
        this.messageTextObject
            .setText(this.currentTrashItemData.messagePreprocessingComplete)
            .setVisible(true);

        this.tweens.add({
            targets: this.preprocessingItemImage,
            alpha: 0,
            duration: 1500,
            onComplete: () => {
                this.time.delayedCall(500, () => this.startCleanupAnimation());
            },
        });
    }

    clearMessageBoard() {
        this.messageCommandImages.forEach((image) => image.destroy());
        this.messageTexts.forEach((text) => text.destroy());
        this.messageCommandImages = [];
        this.messageTexts = [];
    }

    startCleanupAnimation() {
        this.tweens.add({
            targets: this.preprocessingItemImage,
            alpha: 0,
            duration: 500,
            onComplete: () => {
                this.preprocessingItemImage.destroy();
                this.tweens.add({
                    targets: this.warningSlide,
                    x: -1500,
                    duration: 1500,
                    ease: 'Power2',
                    onComplete: () => {
                        this.warningSlide.destroy();
                        this.fadeOutBackground();
                    },
                });
            },
        });
    }

    fadeOutBackground() {
        this.tweens.add({
            targets: this.preprocessingPopupBg,
            alpha: 0,
            duration: 1000,
            onComplete: () => {
                this.preprocessingPopupBg.destroy();

                this.restartGameWithPreprocessedItem();
            },
        });
    }

    restartGameWithPreprocessedItem() {
        const itemData = this.currentTrashItemData;

        // From here on the item is sorted like a type 1 item
        this.currentGameType = 1;
        this.currentTrashItemGraphic.destroy();
        this.currentOpenBinIndex = -1;
        this.resetAllBins();

        this.dropItemInCenterLane(itemData, `${itemData.id}_preprocessed_img`);
        this.messageTextObject.setText('자, 이제 그럼 다시 분리배출 해볼까?').setVisible(true);
    }

    closeBin(index) {
        this.binImages[index]
            .setTexture(`${this.binKeys[index]}_img`)
            .setDisplaySize(50, 34)
            .setPosition(this.binXPositions[index], 581);
    }

    openBin(index) {
        this.binImages[index]
            .setTexture(`${this.binKeys[index]}_open_img`)
            .setDisplaySize(51.14, 46.47)
            .setPosition(this.binXPositions[index] - 2, 568.53);
    }

    updateBinVisuals(newLaneIndex) {
        if (this.currentGameType === 3) {
            this.laneIndicatorLine.setVisible(false);
            return;
        }

        if (this.currentOpenBinIndex !== -1 && this.currentOpenBinIndex !== newLaneIndex) {
            this.closeBin(this.currentOpenBinIndex);
        }

        this.openBin(newLaneIndex);
        this.laneIndicatorLine
            .setTexture('lane_line_img')
            .setPosition(70 + newLaneIndex * 60, 280)
            .setDisplaySize(60, 335)
            .setVisible(true)
            .setOrigin(0, 0);

        this.currentOpenBinIndex = newLaneIndex;
    }

    moveLaneHorizontal(direction) {
        const nextLaneIndex = this.currentLaneIndex + direction;
        if (nextLaneIndex < 0 || nextLaneIndex >= this.binKeys.length) return;

        this.currentLaneIndex = nextLaneIndex;
        const targetX = this.laneCenterXPositions[nextLaneIndex];
        this.currentTrashItemGraphic.x = targetX;
        if (this.touchText) {
            this.touchText.x = targetX + this.currentTrashItemGraphic.displayWidth / 2;
        }

        this.updateBinVisuals(nextLaneIndex);
    }

    triggerResultState(laneIndex) {
        const itemData = this.currentTrashItemData;
        const isCorrect =
            this.currentGameType === 3
                ? laneIndex === (itemData.correctAnswer === 'left' ? 0 : 1)
                : this.binKeys[laneIndex] === itemData.correctBin;

        this.updateLineColor(isCorrect);
        this.showItemCollisionEffect();
        this.messageTextObject.setText(isCorrect ? itemData.messageCorrect : itemData.messageIncorrect);

        if (isCorrect) {
            this.time.delayedCall(this.ANIMATION_TIMING.NEXT_ROUND_DELAY, () => {
                if (this.isProcessingResult) {
                    this.addRoundScore();
                    this.proceedToNextRound();
                }
            });
            return;
        }

        this.health--;
        this.updateHealthUI();
        if (this.health <= 0) {
            this.gameOver();
            return;
        }

        this.tweens.killTweensOf(this.currentTrashItemGraphic);
        this.time.delayedCall(800, () => this.showIncorrectPopup());
    }

    updateLineColor(isCorrect) {
        this.laneIndicatorLine
            .setTexture(isCorrect ? 'green_line_img' : 'red_line_img')
            .setPosition(70 + this.currentLaneIndex * 60, 280)
            .setDisplaySize(60, 335);
    }

    showItemCollisionEffect() {
        const itemGraphic = this.currentTrashItemGraphic;
        const blackImageKey = `${this.currentTrashItemData.id}_black_img`;

        this.tweens.add({
            targets: itemGraphic,
            alpha: 0.5,
            duration: this.ANIMATION_TIMING.BLINK_DURATION,
            yoyo: true,
            repeat: this.ANIMATION_TIMING.BLINK_COUNT,
            onComplete: () => {
                if (!itemGraphic.scene) return;

                if (this.textures.exists(blackImageKey)) {
                    itemGraphic.setTexture(blackImageKey);
                }

                this.tweens.add({
                    targets: itemGraphic,
                    alpha: 0,
                    duration: this.ANIMATION_TIMING.FADE_OUT_DURATION,
                    ease: 'Power2',
                    onComplete: () => {
                        itemGraphic.destroy();
                        if (this.currentTrashItemGraphic === itemGraphic) {
                            this.currentTrashItemGraphic = null;
                        }
                    },
                });
            },
        });
    }

    showIncorrectPopup() {
        this.incorrectPopupBg = this.createPopupBackground();

        this.tweens.add({
            targets: this.incorrectPopupBg,
            alpha: 0.8,
            duration: 800,
            ease: 'Linear',
            onComplete: () => {
                this.time.delayedCall(300, () => this.createRetryButton());
            },
        });
    }

    createRetryButton() {
        this.retryButton = this.add
            .image(180, 360, 'retry_button')
            .setOrigin(0, 0)
            .setInteractive()
            .setDisplaySize(80, 85)
            .setDepth(26);

        this.retryButton.on('pointerdown', () => {
            this.hideIncorrectPopup();
            this.resetCurrentRound();
        });
    }

    hideIncorrectPopup() {
        this.retryButton.destroy();
        this.retryButton = null;
        this.incorrectPopupBg.destroy();
        this.incorrectPopupBg = null;
    }

    addRoundScore() {
        this.score += 100 * this.currentTrashItemData.difficulty;
        this.scoreText.setText(`${this.score}`);
    }

    proceedToNextRound() {
        this.fallCount = 0;

        const nextRoundData = this.getRoundData().find((round) => round.round === this.currentRound + 1);
        if (!nextRoundData) {
            this.completeLevel();
            return;
        }

        if (nextRoundData.isSpecial) {
            this.time.delayedCall(1500, () => this.showSpecialPopup());
            return;
        }

        this.currentRound++;
        this.updateRoundsUI();
        this.spawnWasteItem();
    }

    showSpecialPopup() {
        this.specialPopupBg = this.createPopupBackground();
        this.messageTextObject.setText(this.specialData.popupMessage).setVisible(true);

        this.tweens.add({
            targets: this.specialPopupBg,
            alpha: 1,
            duration: 500,
            onComplete: () => this.showSpecialWarningAnimation(),
        });
    }

    showSpecialWarningAnimation() {
        const { width } = this.sys.game.canvas;

        this.specialWarningSlide = this.add
            .image(width + 700, 243, this.specialData.warningImageKey)
            .setOrigin(0, 0)
            .setDepth(26)
            .setDisplaySize(1300, 353.53);

        this.tweens.add({
            targets: this.specialWarningSlide,
            x: -448,
            duration: 1500,
            ease: 'Power2',
            onComplete: () => {
                this.showSpecialIntroText();
            },
        });
    }

    showSpecialIntroText() {
        const centerX = this.sys.game.canvas.width / 2;

        const specialRoundText = this.add
            .text(centerX, 391, '<special round>', {
                font: '24px "머니그라피"',
                fill: '#303030',
                align: 'center',
            })
            .setOrigin(0.5, 0)
            .setAlpha(0.5)
            .setDepth(30);

        const infoText = this.add
            .text(centerX, 423, this.specialData.introText, {
                font: '24px "머니그라피"',
                fill: '#303030',
                align: 'center',
            })
            .setOrigin(0.5, 0)
            .setDepth(30);

        this.time.delayedCall(2000, () => {
            this.tweens.add({
                targets: [specialRoundText, infoText],
                alpha: 0,
                duration: 700,
                onComplete: () => {
                    specialRoundText.destroy();
                    infoText.destroy();
                    this.initializeSpecialSteps();
                },
            });
        });
    }

    initializeSpecialSteps() {
        this.specialStepInputEnabled = true;
        this.displaySpecialStepContent(0);
        this.initializeSpecialCommandKeys();
    }

    displaySpecialStepContent(stepIndex) {
        if (this.specialStepImage) this.specialStepImage.destroy();
        if (this.specialStepText) this.specialStepText.destroy();

        const step = this.specialData.steps[stepIndex];

        if (this.messageTextObject) {
            this.messageTextObject.setText('종이팩의 재활용 과정을 알아보자!');
            this.messageTextObject.setVisible(true);
        }

        this.specialStepImage = this.add
            .image(40, 358, step.imageKey)
            .setOrigin(0, 0)
            .setDisplaySize(160, 160)
            .setDepth(27)
            .setAlpha(0);

        this.specialStepText = this.add
            .text(80, 308, step.text, {
                font: '20px "머니그라피"',
                fill: '#303030',
                align: 'center',
            })
            .setOrigin(0, 0)
            .setDepth(27)
            .setAlpha(0);

        this.tweens.add({
            targets: [this.specialStepImage, this.specialStepText],
            alpha: 1,
            duration: 500,
            ease: 'Power2',
        });
    }

    initializeSpecialCommandKeys() {
        const commands = this.specialData.steps.flatMap((step, stepIndex) =>
            step.commands.map(({ action }) => ({ action, stepIndex })),
        );

        this.activeKeyIndex = 0;
        this.specialCommandKeys = commands.map(({ action, stepIndex }, i) => {
            const isActive = i === 0;
            const keyImg = this.add
                .image(238 + i * 24, 418, this.commandKeyTexture(action, isActive))
                .setDisplaySize(40, 43)
                .setOrigin(0, 0)
                .setDepth(28 + (commands.length - i));
            return Object.assign(keyImg, { active: isActive, action, stepIndex });
        });

        this.handleSpecialCommand();
    }
    handleSpecialCommand() {
        const keyActions = {
            [Phaser.Input.Keyboard.KeyCodes.LEFT]: 'left',
            [Phaser.Input.Keyboard.KeyCodes.DOWN]: 'down',
            [Phaser.Input.Keyboard.KeyCodes.RIGHT]: 'right',
        };

        this.input.keyboard.on('keydown', (event) => {
            const action = keyActions[event.keyCode];
            if (action && this.specialStepInputEnabled) {
                this.processSpecialCommandInput(action);
            }
        });

        Object.entries(this.commandButtons).forEach(([direction, button]) => {
            button.off('pointerdown');
            button.on('pointerdown', () => {
                if (this.specialStepInputEnabled) {
                    this.processSpecialCommandInput(direction);
                }
            });
        });
    }

    finishSpecialRound() {
        this.specialStepInputEnabled = false;
        this.messageTextObject.setText(this.specialData.completeMessage);
        this.time.delayedCall(2500, () => this.cleanupSpecialRound());
    }

    processSpecialCommandInput(action) {
        if (!this.canClick || !this.checkTouchDelay()) return;

        const currentKey = this.specialCommandKeys[this.activeKeyIndex];
        if (!currentKey) return;

        if (action !== currentKey.action) {
            this.tweens.add({
                targets: currentKey,
                x: currentKey.x + 5,
                duration: 50,
                yoyo: true,
                repeat: 2,
            });
            return;
        }

        this.disableClickTemporarily();
        currentKey.active = false;
        this.tweens.add({
            targets: currentKey,
            y: currentKey.y - 50,
            alpha: 0,
            duration: 400,
            onComplete: () => this.advanceSpecialCommandKey(currentKey),
        });
    }

    advanceSpecialCommandKey(currentKey) {
        currentKey.destroy();
        this.activeKeyIndex++;

        const nextKey = this.specialCommandKeys[this.activeKeyIndex];
        if (!nextKey) {
            this.finishSpecialRound();
            return;
        }

        this.specialCommandKeys.slice(this.activeKeyIndex).forEach((key, i) => {
            this.tweens.add({ targets: key, x: 238 + i * 24, duration: 300 });
        });

        nextKey.active = true;
        nextKey.setTexture(this.commandKeyTexture(nextKey.action));
        if (nextKey.stepIndex !== currentKey.stepIndex) {
            this.displaySpecialStepContent(nextKey.stepIndex);
        }
    }

    cleanupSpecialRound() {
        this.specialStepImage.destroy();
        this.specialStepText.destroy();
        this.specialCommandKeys.forEach((key) => key.destroy());

        this.tweens.add({
            targets: this.specialWarningSlide,
            x: -1500,
            duration: 1500,
            onComplete: () => {
                this.specialWarningSlide.destroy();
                this.tweens.add({
                    targets: this.specialPopupBg,
                    alpha: 0,
                    duration: 500,
                    onComplete: () => {
                        this.specialPopupBg.destroy();
                        this.score += this.specialData.bonusScore;
                        this.scoreText.setText(`${this.score}`);
                        this.completeLevel();
                    },
                });
            },
        });
    }

    resetCurrentRound() {
        this.tweens.killAll();
        this.fallCount = 0;

        if (this.touchText) {
            this.touchText.destroy();
            this.touchText = null;
        }
        if (this.currentTrashItemGraphic) {
            this.currentTrashItemGraphic.destroy();
            this.currentTrashItemGraphic = null;
        }

        this.spawnWasteItem();
    }

    completeLevel() {
        // Fade out one group after another: top bar, play area, message box, buttons
        const groups = [
            { targets: this.topUI, x: '-=500' },
            {
                targets: [
                    this.mainPanelImage,
                    this.itemNameText,
                    ...this.heartGraphics,
                    ...this.roundGraphics,
                    ...this.binImages,
                    ...this.binNameTexts,
                    this.laneIndicatorLine,
                    this.type3LeftText,
                    this.type3RightText,
                ],
            },
            { targets: [this.messageAreaGraphic, this.messageTextObject] },
            { targets: Object.values(this.commandButtons), x: '-=500' },
        ];

        const fadeOutGroup = (index) => {
            if (index === groups.length) {
                this.time.delayedCall(200, () => this.showResultScene());
                return;
            }
            this.tweens.add({
                ...groups[index],
                alpha: 0,
                duration: 500,
                ease: 'Power2',
                onComplete: () => fadeOutGroup(index + 1),
            });
        };
        fadeOutGroup(0);
    }

    showResultScene() {
        // Final points = level score x (average time / actual time), limited to x0.5 - x2
        const elapsed = this.time.now - this.levelStartTime;
        const timeBonusRatio = Phaser.Math.Clamp(this.AVERAGE_LEVEL_TIME / Math.max(elapsed, 1), 0.5, 2);
        const totalScore = Math.round(this.score * timeBonusRatio);

        const savedPoint = parseInt(localStorage.getItem('totalPoint') || '0', 10);
        localStorage.setItem('totalPoint', savedPoint + totalScore);

        this.scene.start('ResultScene', {
            level: this.level,
            trashCount: this.getRoundData().length,
            baseScore: this.score,
            totalScore,
            timeBonus: timeBonusRatio.toFixed(2),
            elapsed: Math.round(elapsed / 1000),
            health: this.health,
        });
    }

    updateHealthUI() {
        this.heartGraphics.forEach((heart, i) => {
            heart.setTexture(i < this.health ? 'heart_full_img' : 'heart_empty_img');
        });
    }

    updateRoundsUI() {
        const roundSize = 15;
        const roundSpacing = 5;

        this.roundGraphics.forEach((roundImg, i) => {
            const x = 80 + i * (roundSize + roundSpacing);
            if (i === 0) {
                roundImg.setTexture('round_black_img').setPosition(x, 260);
            } else if (i < this.currentRound) {
                // The connected image includes the line to the previous dot
                roundImg.setTexture('round_connected_img').setPosition(x - roundSpacing, 260);
            } else {
                roundImg.setTexture('round_gray_img').setPosition(x, 260);
            }
        });
    }

    resetGameState() {
        this.levelStartTime = this.time.now;
        this.switchGameTypeUI(this.currentGameType);
        this.scoreText.setText(`${this.score}`);
        this.levelText.setText(`${this.level}`);
        this.updateHealthUI();
        this.spawnWasteItem();
    }

    resetAllBins() {
        this.binImages.forEach((_, index) => this.closeBin(index));
        this.laneIndicatorLine.setVisible(false);
    }

    gameOver() {
        this.tweens.killAll();
        this.messageTextObject.setText('게임 오버!\n다음에 다시 도전하세요!');
        this.incorrectPopupBg = this.createPopupBackground();

        this.tweens.add({
            targets: this.incorrectPopupBg,
            alpha: 0.8,
            duration: 800,
            ease: 'Linear',
            onComplete: () => {
                const style = { fill: '#ffffff', align: 'center' };
                this.add
                    .text(220, 350, '게임 오버', { ...style, font: '32px "머니그라피"' })
                    .setOrigin(0.5)
                    .setDepth(26);
                this.add
                    .rectangle(220, 450, 180, 60, 0x0000ff)
                    .setInteractive()
                    .setDepth(26)
                    .on('pointerdown', () => this.scene.start('BootScene'));
                this.add
                    .text(220, 450, '다시 시작', { ...style, font: '24px "머니그라피"' })
                    .setOrigin(0.5)
                    .setDepth(27);
            },
        });
    }
}
