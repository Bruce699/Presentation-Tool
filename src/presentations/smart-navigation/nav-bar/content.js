export const categories = ['phones', 'wireless', 'watches', 'earbuds', 'home', 'tablets', 'laptops', 'glasses', 'accessories', 'offers'];

export const defaultCategoryOrder = ['phones', 'watches', 'earbuds', 'home', 'tablets', 'wireless', 'laptops', 'accessories', 'offers'];

const links = {
  student: 'https://store.google.com/collection/offers?hl=',
  audio: 'https://store.google.com/category/earbuds?hl=',
  tradein: 'https://store.google.com/magazine/trade_in?hl=',
  compare: 'https://store.google.com/category/phones?hl=',
  fitness: 'https://store.google.com/category/watches_trackers?hl=',
  connected: 'https://store.google.com/category/connected_home?hl=',
  energy: 'https://store.google.com/category/connected_home?hl=',
  travel: 'https://store.google.com/category/earbuds?hl=',
  delivery: 'https://store.google.com/orderhistory?hl=',
  arrival: 'https://store.google.com/orderhistory?hl=',
  tradeinvalue: 'https://store.google.com/magazine/trade_in?hl=',
  setup: 'https://support.google.com/pixelphone/?hl=',
  explore: 'https://store.google.com/?hl=',
};

const shortcutIcons = { student: 'school', audio: 'headphones', tradein: 'swap_horiz', compare: 'compare', fitness: 'exercise', connected: 'home', energy: 'eco', travel: 'flight', delivery: 'local_shipping', setup: 'settings', explore: 'explore', arrival: 'local_shipping', tradeinvalue: 'mobile_check' };

function makeShortcuts(language, entries) {
  return Object.fromEntries(Object.entries(entries).map(([id, [label, description]]) => [id, {
    label,
    description,
    icon: shortcutIcons[id],
    url: links[id] + language,
  }]));
}

export const locales = {
  en: {
    name: 'English', nativeName: 'English', region: 'United States',
    categories: { phones: 'Phones', wireless: 'Fi Wireless', watches: 'Watches & Trackers', earbuds: 'Earbuds', home: 'Smart Home', tablets: 'Tablets', laptops: 'Laptops', glasses: 'Smart Glasses', accessories: 'Accessories', offers: 'Offers' },
    more: 'More', support: 'Support', stores: 'Stores', search: 'Search', cart: 'Cart', ecosystem: 'Google ecosystem', needHelp: 'Need help with anything?', helpPrompt: 'How can I help?',
    shortcuts: makeShortcuts('en-US', {
      student: ['Looking for student discounts?', 'Find offers for your next chapter.'],
      audio: ['Explore spatial audio', 'Find earbuds for studying, streaming, and everything in between.'],
      tradein: ['Check your trade-in value', 'See what your current phone could be worth.'],
      compare: ['Find your perfect match', 'Compare Google devices and find what fits.'],
      fitness: ['Find your fitness companion', 'Explore watches and trackers for your goals.'],
      connected: ['Build your connected home', 'Discover devices that work better together.'],
      energy: ['Make your home more efficient', 'Explore helpful smart home devices.'],
      travel: ['Find your travel essentials', 'Explore audio and devices for your next trip.'],
      delivery: ['Track your recent order', 'Check delivery updates in your order history.'],
      arrival: ['Your Pixel 10 Pro will arrive in 2 days', 'See delivery updates in your order history.'],
      tradeinvalue: ['Verify your trade-in value', 'Confirm what your current phone is worth.'],
      setup: ['Set up your new Pixel', 'Get started with tips and support.'],
      explore: ['Explore the latest from Google', 'Discover your next favorite device.'],
    }),
  },
  ja: {
    name: 'Japanese', nativeName: '日本語', region: '日本',
    categories: { phones: 'スマートフォン', wireless: 'Fi ワイヤレス', watches: 'ウォッチとトラッカー', earbuds: 'イヤホン', home: 'スマートホーム', tablets: 'タブレット', laptops: 'ノートパソコン', accessories: 'アクセサリ', offers: 'キャンペーン' },
    more: 'その他', support: 'サポート', stores: '店舗情報', search: '検索', cart: 'カート', ecosystem: 'Google のエコシステム', needHelp: 'お困りですか？', helpPrompt: 'ご用件をお聞かせください',
    shortcuts: makeShortcuts('ja', {
      student: ['学生向けの特典をチェック', '新生活にぴったりの特典を見つけましょう。'],
      audio: ['空間オーディオを体験', '勉強にも音楽にもぴったりのイヤホンを探しましょう。'],
      tradein: ['下取り額を確認', '今お使いのスマートフォンの下取り額を確認できます。'],
      compare: ['ぴったりのデバイスを探す', 'Google のデバイスを比較して選びましょう。'],
      fitness: ['運動のパートナーを探す', '目標に合うウォッチやトラッカーを見つけましょう。'],
      connected: ['つながるスマートホームへ', '一緒に使うとさらに便利なデバイスをご紹介します。'],
      energy: ['もっと快適で省エネな家に', '毎日の暮らしに役立つスマートホーム製品を探しましょう。'],
      travel: ['旅にぴったりのアイテム', '次の旅行で活躍するイヤホンやデバイスを探しましょう。'],
      arrival: ['スマホはあと2日で届きます', '注文履歴から最新の配送状況を確認できます。'],
      tradeinvalue: ['下取り額を確認', '今お使いのスマートフォンの下取り額を確認できます。'],
      delivery: ['注文の配送状況を確認', '注文履歴から最新の配送状況を確認できます。'],
      setup: ['新しい Pixel を設定', '使い始めるためのヒントやサポートをご案内します。'],
      explore: ['Google の最新製品を見る', '次のお気に入りのデバイスを見つけましょう。'],
    }),
  },
  fr: {
    name: 'French', nativeName: 'Français', region: 'France',
    categories: { phones: 'Téléphones', wireless: 'Fi Wireless', watches: 'Montres et bracelets', earbuds: 'Écouteurs', home: 'Maison connectée', tablets: 'Tablettes', laptops: 'Ordinateurs', accessories: 'Accessoires', offers: 'Offres' },
    more: 'Plus', support: 'Assistance', stores: 'Magasins', search: 'Rechercher', cart: 'Panier', ecosystem: 'Écosystème Google', needHelp: 'Besoin d’aide ?', helpPrompt: 'Comment puis-je vous aider ?',
    shortcuts: makeShortcuts('fr', {
      student: ['Découvrez les offres étudiantes', 'Des offres pour votre nouvelle vie étudiante.'],
      audio: ['Découvrez l’audio spatial', 'Des écouteurs pour étudier, écouter et profiter.'],
      tradein: ['Estimez votre reprise', 'Découvrez la valeur de votre téléphone actuel.'],
      compare: ['Trouvez l’appareil idéal', 'Comparez les appareils Google selon vos besoins.'],
      fitness: ['Votre partenaire pour bouger', 'Découvrez les montres et bracelets adaptés à vos objectifs.'],
      connected: ['Créez votre maison connectée', 'Des appareils encore plus pratiques ensemble.'],
      energy: ['Une maison plus économe', 'Découvrez des appareils utiles au quotidien.'],
      travel: ['Les essentiels pour voyager', 'Des écouteurs et appareils pour votre prochain voyage.'],
      delivery: ['Suivez votre commande', 'Retrouvez les informations de livraison dans vos commandes.'],
      setup: ['Configurez votre nouveau Pixel', 'Des conseils et de l’aide pour bien démarrer.'],
      explore: ['Découvrez les nouveautés Google', 'Trouvez votre prochain appareil préféré.'],
    }),
  },
  de: {
    name: 'German', nativeName: 'Deutsch', region: 'Deutschland',
    categories: { phones: 'Smartphones', wireless: 'Fi Wireless', watches: 'Smartwatches & Tracker', earbuds: 'Kopfhörer', home: 'Smart Home', tablets: 'Tablets', laptops: 'Laptops', accessories: 'Zubehör', offers: 'Angebote' },
    more: 'Mehr', support: 'Hilfe', stores: 'Geschäfte', search: 'Suchen', cart: 'Warenkorb', ecosystem: 'Google Ökosystem', needHelp: 'Brauchen Sie Hilfe?', helpPrompt: 'Wie kann ich helfen?',
    shortcuts: makeShortcuts('de', {
      student: ['Vorteile für Studierende', 'Entdecken Sie Angebote für den Studienstart.'],
      audio: ['3D-Audio entdecken', 'Die passenden Kopfhörer zum Lernen, Streamen und Entspannen.'],
      tradein: ['Eintauschwert prüfen', 'Erfahren Sie, was Ihr aktuelles Smartphone wert ist.'],
      compare: ['Das passende Gerät finden', 'Vergleichen Sie Google Geräte nach Ihren Bedürfnissen.'],
      fitness: ['Ihr Begleiter fürs Training', 'Entdecken Sie Smartwatches und Tracker für Ihre Ziele.'],
      connected: ['Ihr vernetztes Zuhause', 'Entdecken Sie Geräte, die zusammen noch mehr können.'],
      energy: ['Energieeffizienter wohnen', 'Praktische Geräte für ein smarteres Zuhause.'],
      travel: ['Alles für Ihre nächste Reise', 'Entdecken Sie Kopfhörer und Geräte für unterwegs.'],
      arrival: ['Ihr Pixel kommt in 2 Tagen an', 'Prüfen Sie die Lieferung in Ihrem Bestellverlauf.'],
      tradeinvalue: ['Eintauschwert prüfen', 'Erfahren Sie, was Ihr aktuelles Smartphone wert ist.'],
      delivery: ['Ihre Bestellung verfolgen', 'Prüfen Sie die Lieferung in Ihrem Bestellverlauf.'],
      setup: ['Ihr neues Pixel einrichten', 'Tipps und Unterstützung für den Einstieg.'],
      explore: ['Neuheiten von Google entdecken', 'Finden Sie Ihr nächstes Lieblingsgerät.'],
    }),
  },
};

export const scenarioPresets = [
  { id: 'college', label: 'Starting college', context: 'The user just got into college and is getting ready for campus life.' },
  { id: 'upgrade', label: 'Upgrading a phone', context: 'The user wants to upgrade their old phone and is interested in a trade-in.' },
  { id: 'fitness', label: 'Getting active', context: 'The user is training for their first marathon and wants to track their fitness.' },
  { id: 'new-home', label: 'Moving home', context: 'The user is moving into a new home and wants to make it smarter.' },
  { id: 'recent-order', label: 'A new Pixel', context: 'The user just ordered a Pixel two weeks ago.' },
];

const rules = [
  {
    id: 'college', test: /college|universit|campus|student|étudiant|studier|studium|大学|学生|入学|新学期/i,
    order: ['phones', 'tablets', 'earbuds', 'offers', 'watches'], shortcutIds: ['student', 'audio'],
    reason: 'Devices and shortcuts for a new chapter at college.',
  },
  {
    id: 'recent-order', test: /(?:bought|purchased|ordered|commandé|commander|acheté|bestellt|gekauft|購入|注文)|(?:just|recent|already|new|two weeks|2 weeks|last week|yesterday|vient|récemment|bestellt|gekauft|neues|新しい|購入|注文).{0,60}(?:order|bought|purchas|pixel|commande|acheté|bestell|kauf|届|購入|注文)|(?:order|bought|purchas|pixel|commande|acheté|bestell|kauf|購入|注文).{0,60}(?:recent|ago|week|yesterday|récemment|semaines|wochen|gestern|前|先週)/i,
    order: ['accessories', 'watches', 'earbuds', 'tablets', 'phones'], shortcutIds: ['delivery', 'setup'],
    reason: 'Helpful next steps and accessories for a recent purchase.',
  },
  {
    id: 'upgrade', test: /upgrad|trade.?in|old phone|replace.{0,20}phone|reprise|remplac.{0,20}téléphone|eintausch|altes.{0,15}(?:handy|smartphone)|買い替|下取り|機種変更/i,
    order: ['phones', 'watches', 'earbuds', 'offers', 'accessories'], shortcutIds: ['tradein', 'compare'],
    reason: 'Phones, comparisons, and trade-in help for an upgrade.',
  },
  {
    id: 'fitness', test: /fitness|marathon|running|runner|workout|gym|train|sport|jogg|lauf|運動|フィットネス|マラソン|ランニング|ジム/i,
    order: ['watches', 'earbuds', 'phones', 'accessories', 'home'], shortcutIds: ['fitness', 'compare'],
    reason: 'Wearables and audio for movement and personal goals.',
  },
  {
    id: 'new-home', test: /new home|new house|moving|smart home|maison|déménag|emménag|umzug|umzieh|neue.{0,15}(?:wohnung|haus)|neues.{0,15}zuhause|引っ越|引越|新居|スマートホーム/i,
    order: ['home', 'earbuds', 'phones', 'accessories', 'tablets'], shortcutIds: ['connected', 'energy'],
    reason: 'Connected devices and helpful ideas for a new home.',
  },
  {
    id: 'travel', test: /travel|trip|flight|vacation|voyag|vacances|reise|urlaub|flug|旅行|出張|飛行機/i,
    order: ['phones', 'earbuds', 'watches', 'tablets', 'accessories'], shortcutIds: ['travel', 'tradein'],
    reason: 'Portable devices and audio for the next trip.',
  },
];

export function getRecommendation(context = '') {
  const input = String(context).trim();
  if (!input) return { id: 'default', order: [...defaultCategoryOrder], shortcutIds: [], reason: 'The original navigation, ready for context.' };
  const rule = rules.find(({ test }) => test.test(input));
  if (!rule) return { id: 'explore', order: [...defaultCategoryOrder], shortcutIds: ['explore', 'compare'], reason: 'Explore Google devices and compare what fits your needs.' };
  return { id: rule.id, order: [...rule.order, ...categories.filter(id => !rule.order.includes(id))], shortcutIds: [...rule.shortcutIds], reason: rule.reason };
}
