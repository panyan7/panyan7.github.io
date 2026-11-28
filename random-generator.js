// Each pair describes one choice, so switching languages keeps the same three items.
const randomFavorites = {
    concept: [
        ['Postmodernism', '后现代主义'], ['Magical Realism', '魔幻现实主义'],
        ['Stream of Consciousness', '意识流'], ['Latin American Literature', '拉美文学'],
        ['Existentialism', '存在主义'], ['Romanticism', '浪漫主义'],
        ['Surrealist Poetry', '超现实主义诗歌'], ['Undecidability', '不可判定性'],
        ['Randomness', '随机性']
    ],
    creator: [
        ['Roberto Bolaño', '罗贝托·波拉尼奥'], ['Jorge Luis Borges', '豪尔赫·路易斯·博尔赫斯'],
        ['Thomas Pynchon', '托马斯·品钦'], ['Joel Meyerowitz', '乔尔·迈耶罗维茨'],
        ['Stephen Shore', '斯蒂芬·肖尔'], ['Rinko Kawauchi', '川内伦子'],
        ['David Lynch', '大卫·林奇'], ['Wong Kar-Wai', '王家卫'], ['Ang Lee', '李安']
    ],
    work: [
        ['One Hundred Years of Solitude', '百年孤独'], ['Pedro Páramo', '佩德罗·巴拉莫'],
        ['Residence on Earth', '大地上的居所'], ["Gravity's Rainbow", '万有引力之虹'],
        ['The Savage Detectives', '荒野侦探'], ['2666', '2666'], ['Uncommon Places', '不寻常之地'],
        ['Mulholland Drive', '穆赫兰道'], ['Pulp Fiction', '低俗小说'], ['The Matrix', '黑客帝国']
    ]
};

document.addEventListener('DOMContentLoaded', () => {
    const selected = {};
    const generateButton = document.getElementById('generate-random');
    function render() {
        for (const [kind, pair] of Object.entries(selected)) {
            document.getElementById('random-' + kind).textContent = SiteLanguage.text(...pair);
        }
    }
    function shuffle() {
        for (const [kind, choices] of Object.entries(randomFavorites)) {
            selected[kind] = choices[Math.floor(Math.random() * choices.length)];
        }
        render();
        generateButton.style.transform = 'scale(0.95)';
        setTimeout(() => { generateButton.style.transform = 'scale(1)'; }, 150);
    }
    generateButton.addEventListener('click', shuffle);
    document.addEventListener('site-language-change', render);
    shuffle();
});
