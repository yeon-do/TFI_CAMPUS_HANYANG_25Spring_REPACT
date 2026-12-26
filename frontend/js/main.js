// Global so the running game can be inspected from the browser console
const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 440,
    height: 956,
    backgroundColor: '#3cbb89',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        min: { width: 220, height: 478 },
        max: { width: 440, height: 956 },
    },
    input: {
        touch: { capture: false },
    },
    dom: {
        createContainer: true,
    },
    // The first scene starts automatically. The game opens on the title menu so it can be played
    // while the backend is off; to bring login back, move LoginScene to the top.
    scene: [
        BootScene,
        LoginScene,
        SignupScene,
        LoginInputScene,
        HowToPlayScene,
        MyPageScene,
        GameScene,
        DexScene,
        ResultScene,
    ],
});

document.addEventListener(
    'touchstart',
    () => {
        const page = document.documentElement;
        const requestFullscreen = page.requestFullscreen || page.webkitRequestFullscreen;
        if (requestFullscreen) requestFullscreen.call(page);
    },
    { once: true },
);

// Keep long presses and drags from triggering browser actions during play
['contextmenu', 'copy', 'cut', 'paste', 'selectstart', 'dragstart'].forEach((type) => {
    document.addEventListener(type, (event) => event.preventDefault());
});
