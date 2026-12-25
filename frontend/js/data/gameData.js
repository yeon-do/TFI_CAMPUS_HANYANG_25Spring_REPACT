// Item rounds for each level. Types: 1 = sort, 2 = preprocess then sort, 3 = two-choice quiz
const LEVEL_ROUNDS = {
    1: [
        { round: 1, itemId: 'glass_bottle', type: 1 },
        { round: 2, itemId: 'milk_carton', type: 2 },
        { round: 3, itemId: 'newspaper', type: 1 },
        { round: 4, itemId: 'plastic_bottle', type: 2 },
        { round: 5, itemId: 'chicken_bone', type: 3 },
    ],
    2: [
        { round: 1, itemId: 'can', type: 1 },
        { round: 2, itemId: 'tang', type: 3 },
        { round: 3, itemId: 'book', type: 1 },
        { round: 4, itemId: 'deliverplastic', type: 2 },
        { round: 5, itemId: 'soimilk', type: 2 },
    ],
    3: [
        { round: 1, itemId: 'handwash', type: 2 },
        { round: 2, itemId: 'localstock', type: 1 },
        { round: 3, itemId: 'heimili', type: 2 },
        { round: 4, isSpecial: true },
    ],
};

const BIN_KEYS = ['bin_glass', 'bin_paper', 'bin_pack', 'bin_can', 'bin_plastic'];
const BIN_NAMES = ['유리병', '종이', '종이팩', '캔고철', '플라스틱'];

const WASTE_ITEMS = [
    {
        id: 'glass_bottle',
        name: '유리병',
        type: 1,
        difficulty: 1,
        correctBin: 'bin_glass',
        messageInitial: '유리병이 나타났어.\n어디에 분리배출 해야 할까?',
        messageCorrect: '정답이야!\n유리병은 유리 전용 수거함에 버려야 해!',
        messageIncorrect: '오답이야!\n유리병의 배출 방법을 다시 생각해볼까?',
    },
    {
        id: 'newspaper',
        name: '신문지',
        type: 1,
        difficulty: 1,
        correctBin: 'bin_paper',
        messageInitial: '신문지가 나타났어.\n어디에 분리배출 해야 할까?',
        messageCorrect: '정답이야!\n신문지는 종이 전용 수거함에 버려야 해!',
        messageIncorrect: '오답이야!\n신문지의 배출 방법을 다시 생각해볼까?',
    },
    {
        id: 'can',
        name: '음료수 캔',
        type: 1,
        difficulty: 1,
        correctBin: 'bin_can',
        messageInitial: '음료수 캔이 나타났어.\n어디에 분리배출 해야 할까?',
        messageCorrect: '정답이야!\n음료수 캔은 캔 전용 수거함에 버려야 해!',
        messageIncorrect: '오답이야!\n음료수 캔의 배출 방법을 다시 생각해볼까?',
    },
    {
        id: 'book',
        name: '책',
        type: 1,
        difficulty: 1,
        correctBin: 'bin_paper',
        messageInitial: '책이 나타났어.\n어디에 분리배출 해야 할까?',
        messageCorrect: '정답이야!\n책은 종이 전용 수거함에 버려야 해!',
        messageIncorrect: '오답이야!\n책의 배출 방법을 다시 생각해볼까?',
    },
    {
        id: 'localstock',
        name: '비타민 가득 현미팩',
        type: 1,
        difficulty: 2,
        correctBin: 'bin_pack',
        messageInitial: '맛 좋은 유기농 로컬스톡 현미팩이 나타났어.\n어디에 분리배출 해야 할까?',
        messageCorrect: '정답이야! 현미팩은\n종이팩(멸균팩) 전용 수거함에 버려야 해!',
        messageIncorrect: '오답이야!\n현미팩의 배출 방법을 다시 생각해볼까?',
    },

    {
        id: 'milk_carton',
        name: '우유팩',
        preprocessedName: '세척하고 말린 우유팩',
        type: 2,
        difficulty: 3,
        correctBin: 'bin_pack',
        preprocessingSteps: [
            {
                text: '펼치고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '물로 헹군 뒤',
                commands: [{ action: 'down' }],
            },
            {
                text: '말린 다음',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '차곡 차곡 모으기',
                commands: [{ action: 'down' }],
            },
        ],
        messageInitial: 'xx우유 500ml 쓰레기가 나타났어.\n근데 이대로는 분리배출이 안될 것 같은데...',
        messageWarning: 'xx우유 500ml 쓰레기가 나타났어.\n근데 이대로는 분리배출이 안될 것 같은데...',
        messagePreprocessingComplete: '휴, 드디어 우유팩을 분리배출 가능한 \n상태로 만들었어!',
        messageCorrect: '정답이야!\n우유팩은 일반 종이팩으로 배출해야해.',
        messageIncorrect: '오답이야!\n우유팩의 배출 방법을 다시 생각해 볼까?',
    },
    {
        id: 'plastic_bottle',
        name: '플라스틱 병',
        preprocessedName: '라벨 제거한 플라스틱 병',
        type: 2,
        difficulty: 2,
        correctBin: 'bin_plastic',
        preprocessingSteps: [
            {
                text: '라벨을 떼서 버리고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '물로 헹군 뒤',
                commands: [{ action: 'down' }],
            },
            {
                text: '뚜껑을 분리하기',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
        ],
        messageInitial: '플라스틱 병이 나타났어.\n분리배출하려면 준비가 필요해!',
        messageWarning: '쓰레기가 쓰레기통으로 떨어지지 않네?\n플라스틱 병의 분리배출 과정이 필요해!',
        messagePreprocessingComplete: '휴, 드디어 플라스틱 병을 분리배출 가능한 \n상태로 만들었어!',
        messageCorrect: '정답이야!\n플라스틱 병은 플라스틱으로 배출해야해.',
        messageIncorrect: '오답이야!\n우리 한 번 다시 생각해 볼까?',
    },
    {
        id: 'soimilk',
        name: '두유팩',
        preprocessedName: '세척하고 말린 두유팩',
        type: 2,
        difficulty: 3,
        correctBin: 'bin_pack',
        preprocessingSteps: [
            {
                text: '펼치고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '물로 헹군 뒤',
                commands: [{ action: 'down' }],
            },
            {
                text: '말린 다음',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '차곡 차곡 모으기',
                commands: [{ action: 'down' }],
            },
        ],
        messageInitial: 'xx두유 200ml 쓰레기가 나타났어.\n근데 이대로는 분리배출이 안될 것 같은데...',
        messageWarning: 'xx두유 200ml 쓰레기가 나타났어.\n근데 이대로는 분리배출이 안될 것 같은데...',
        messagePreprocessingComplete: '휴, 드디어 두유팩을\n분리배출 가능한 상태로 만들었어!',
        messageCorrect: '정답이야! 두유팩은 멸균팩으로 배출해야해.\n 일반 종이팩과는 구별해야하니 명심해!!!',
        messageIncorrect: '오답이야!\n두유팩의 배출 방법을 다시 생각해 볼까?',
    },
    {
        id: 'deliverplastic',
        name: '양념이 묻은 배달용기',
        preprocessedName: '세척하고 말린 배달용기',
        type: 2,
        difficulty: 3,
        correctBin: 'bin_plastic',
        preprocessingSteps: [
            {
                text: '물로 헹구고',
                commands: [{ action: 'down' }],
            },
            {
                text: '말린 뒤',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '용기만 남긴 채 배출',
                commands: [{ action: 'down' }, { action: 'down' }],
            },
        ],
        messageInitial: '양념이 묻은 배달용기가 나타났어.\n근데 이대로는 분리배출이 안될 것 같은데...',
        messageWarning: '양념이 묻은 배달용기 쓰레기가 나타났어.\n근데 이대로는 분리배출이 안될 것 같은데...',
        messagePreprocessingComplete: '휴, 드디어 양념이 묻은 배달용기를 \n분리배출 가능한 상태로 만들었어!',
        messageCorrect: '정답이야!\n세척한 용기는 플라스틱으로 배출해야해.',
        messageIncorrect: '오답이야!\n배달용기의 배출 방법을 다시 생각해 볼까?',
    },

    {
        id: 'handwash',
        name: '유한킴벌리 핸드워시',
        preprocessedName: '펼쳐서 말린 핸드워시',
        type: 2,
        difficulty: 3,
        correctBin: 'bin_pack',
        preprocessingSteps: [
            {
                text: '펌프와 홀더는 분리해 재사용하고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '물로 헹군 뒤',
                commands: [{ action: 'down' }],
            },
            {
                text: '펼치고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '말린 다음',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '차곡 차곡 모으기',
                commands: [{ action: 'down' }],
            },
        ],
        messageInitial: '다 쓴 유한킴벌리 핸드워시가 나타났어.\n분리배출 후 리필 제품으로 교체하자!',
        messageWarning: '다 쓴 유한킴벌리 핸드워시가 나타났어.\n분리배출 후 리필 제품으로 교체하자!',
        messagePreprocessingComplete: '휴, 드디어 핸드워시 팩을\n분리배출 가능한 상태로 만들었어!',
        messageCorrect: '정답이야! 종이팩(멸균팩)으로 버려야 해.\n일반 종이팩과 구분해야 하는 점 잊지마!',
        messageIncorrect: '오답이야!\n핸드워시 팩 배출 방법을 다시 생각해 볼까?',
    },
    {
        id: 'heimili',
        name: '헤이밀리 주방 세제',
        preprocessedName: '플라스틱을 제거한 세재팩',
        type: 2,
        difficulty: 3,
        correctBin: 'bin_pack',
        preprocessingSteps: [
            {
                text: '입구의 플라스틱 캡을 제거하고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '물로 헹군 뒤',
                commands: [{ action: 'down' }],
            },
            {
                text: '펼치고',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '말려서',
                commands: [{ action: 'left' }, { action: 'right' }],
            },
            {
                text: '차곡 차곡 모으기',
                commands: [{ action: 'down' }],
            },
        ],
        messageInitial: '다 쓴 헤이밀리 주방 세제가 나타났어.\n미세플라스틱 걱정없이 세척할 수 있었어!',
        messageWarning: '다 쓴 헤이밀리 주방 세제가 나타났어.\n미세플라스틱 걱정없이 세척할 수 있었어!',
        messagePreprocessingComplete: '휴, 드디어 헤이밀리 팩을\n분리배출 가능한 상태로 만들었어!',
        messageCorrect: '정답이야! 종이팩(멸균팩)으로 버려야 해.\n일반 종이팩과 구분해야 하는 점 잊지마!',
        messageIncorrect: '오답이야!\n헤이밀리 팩 배출 방법을 다시 생각해 볼까?',
    },

    {
        id: 'chicken_bone',
        name: '닭뼈',
        type: 3,
        difficulty: 2,
        correctBin: 'bin_general',
        quizQuestion: '닭뼈는 어떤 종류의 쓰레기일까?\n알맞은 분리배출 방법을 선택해보자!',
        quizOptions: {
            left: '일반쓰레기',
            right: '음식쓰레기',
        },
        correctAnswer: 'left',
        messageCorrect: '정답이야!\n닭뼈는 일반쓰레기로 버려야 해!',
        messageIncorrect: '오답이야!\n닭뼈의 배출 방법을 다시 생각해볼까?',
    },
    {
        id: 'tang',
        name: '귤 껍질',
        type: 3,
        difficulty: 2,
        correctBin: 'bin_food',
        quizQuestion: '귤 껍질은 어떤 종류의 쓰레기일까?\n알맞은 분리배출 방법을 선택해보자!',
        quizOptions: {
            left: '일반쓰레기',
            right: '음식쓰레기',
        },
        correctAnswer: 'right',
        messageCorrect: '정답이야!\n귤 껍질은 음식쓰레기로 버려야 해!',
        messageIncorrect: '오답이야!\n귤 껍질의 배출 방법을 다시 생각해볼까?',
    },
];

// Level 3 finale: how paper cartons are recycled
const SPECIAL_ROUND = {
    popupMessage: '잠깐! 이렇게 분리배출한 종이팩들은 \n어떻게 재활용되는걸까?',
    warningImageKey: 'special_warning_slide_img',
    introText: '종이팩이 재활용 되는 과정을 알아보자',
    steps: [
        {
            text: '1. 깨끗한 종이팩을 따로 골라줘요.',
            imageKey: 'special_step1_img',
            commands: [{ action: 'left' }],
        },
        {
            text: '2. 물에 담가 펄프와 비닐,\n알루미늄을 깨끗하게 분리해요.',
            imageKey: 'special_step2_img',
            commands: [{ action: 'down' }, { action: 'down' }, { action: 'right' }],
        },
        {
            text: '3. 남은 이물질을 정리하고,\n펄프만 남겨 깨끗하게 다듬어요.',
            imageKey: 'special_step3_img',
            commands: [{ action: 'right' }, { action: 'left' }],
        },
        {
            text: '4. 정리된 펄프는\n부드러운 화장지로 다시 태어나요.',
            imageKey: 'special_step4_img',
            commands: [{ action: 'right' }, { action: 'right' }],
        },
    ],
    bonusScore: 500,
    completeMessage: 'Special Round 500포인트 획득!\n그럼 이제 종이팩 재활용 실천하러 가자!',
};
