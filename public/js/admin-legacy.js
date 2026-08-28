/* ═══════════════════════════════════════════════════════
   DATA.JS — Menu data, reviews, storage helpers
═══════════════════════════════════════════════════════ */

// Default menu (restored on reset)
const DEFAULT_MENU = {
  "zakusky": [
    {
      "n": "Карпатська бринза з медом",
      "d": "Солонувата овеча бринза з гірським медом, волоським горіхом і хрусткими грінками. Ніжний старт для вечері біля вогню.",
      "ingredients": "овеча бринза, мед, волоський горіх, грінки",
      "w": "180г",
      "p": 210,
      "img": "/images/menu/karpatska-brynza-z-medom.webp",
      "b": "НОВИНКА",
      "rating": 4.7,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Сало з часником та зеленню",
      "d": "Домашнє сало тонкого посолу з часником, кропом і чорним перцем. Подаємо з бородинським хлібом та маринованою цибулею.",
      "ingredients": "сало, часник, кріп, чорний хліб, маринована цибуля",
      "w": "180г",
      "p": 190,
      "img": "/images/menu/salo-z-chasnykom.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Мʼясна тарілка «Корона»",
      "d": "Асорті копченої шинка, буженини, бастурми та домашніх ковбасок. Ідеальна закуска для компанії.",
      "ingredients": "буженина, бастурма, шинка, ковбаски, гірчиця",
      "w": "320г",
      "p": 460,
      "img": "/images/menu/miasna-tarilka-korona.webp",
      "b": "ХІТ",
      "rating": 4.9,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Тартар з яловичини",
      "d": "Рубана яловичина з каперсами, жовтком, гірчицею та шалотом. Подаємо з теплими грінками і трюфельною олією.",
      "ingredients": "яловичина, жовток, каперси, шалот, трюфельна олія",
      "w": "170г",
      "p": 390,
      "img": "/images/menu/tartar-z-yalovychyny.webp",
      "b": "ПРЕМІУМ",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Паштет з курячої печінки",
      "d": "Шовковий паштет з карамелізованою цибулею, ягідним конфі та масляною бріошшю. Мʼякий смак із легкою солодкістю.",
      "ingredients": "куряча печінка, цибуля, ягідне конфі, бріош",
      "w": "190г",
      "p": 240,
      "img": "/images/menu/pashtet-z-kuriachoi-pechinky.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Оселедець з печеною картоплею",
      "d": "Філе оселедця з печеною картоплею, маринованою цибулею та ароматною олією. Класика у ресторанному виконанні.",
      "ingredients": "оселедець, картопля, цибуля, зелень, ароматна олія",
      "w": "260г",
      "p": 220,
      "img": "/images/menu/oseledets-z-pechenoiu-kartopleiu.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Мариновані білі гриби",
      "d": "Пружні білі гриби у пряному маринаді з часником і духмяним перцем. Подаємо з молодою зеленню.",
      "ingredients": "білі гриби, часник, духмяний перець, зелень",
      "w": "160г",
      "p": 260,
      "img": "/images/menu/marynovani-bili-hryby.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Овочеве плато з димним хумусом",
      "d": "Свіжі сезонні овочі, печений перець і хумус із легкою димною ноткою. Яскраво, легко та дуже соковито.",
      "ingredients": "огірок, томати, перець, морква, хумус, паприка",
      "w": "300г",
      "p": 230,
      "img": "/images/menu/ovocheve-plato-z-khumusom.webp",
      "b": "НОВИНКА",
      "rating": 4.5,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Брускета з ростбіфом",
      "d": "Хрустка чіабата з тонкими слайсами ростбіфу, руколою та соусом із зернистої гірчиці. Ситна закуска з характером.",
      "ingredients": "чіабата, ростбіф, рукола, гірчичний соус",
      "w": "210г",
      "p": 310,
      "img": "/images/menu/brusketa-z-rostbifom.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Сирна дошка Закарпаття",
      "d": "Бринза, копчений сир, молодий козячий сир і горіхи з медом. Добре пасує до вина та повільної розмови.",
      "ingredients": "бринза, копчений сир, козячий сир, горіхи, мед",
      "w": "280г",
      "p": 430,
      "img": "/images/menu/syrna-doshka-zakarpattia.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Пампушки з часником",
      "d": "Пухкі теплі пампушки з часниковим маслом, зеленню та щіпкою морської солі. Пахнуть так, що їх замовляють першими.",
      "ingredients": "пампушки, часник, вершкове масло, зелень",
      "w": "220г",
      "p": 150,
      "img": "/images/menu/pampushky-z-chasnykom.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ],
  "salaty": [
    {
      "n": "Салат «Закарпатський мисливець»",
      "d": "Копчене мʼясо, лісові гриби, маринована цибуля, рукола та волоський горіх. Насичений салат з ароматом диму.",
      "ingredients": "копчене мʼясо, лісові гриби, рукола, горіх, цибуля",
      "w": "290г",
      "p": 320,
      "img": "/images/menu/salat-zakarpatskyi-myslyvets.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Цезар з курчам гриль",
      "d": "Соковите курча з мангалу, романо, пармезан, хрусткі крутони та густий соус цезар. Знайома класика в нашому стилі.",
      "ingredients": "курча гриль, романо, пармезан, крутони, соус цезар",
      "w": "300г",
      "p": 290,
      "img": "/images/menu/tsezar-z-kurcham-hryl.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Теплий салат з рібаєм",
      "d": "Слайси рібаю medium, рукола, вʼялені томати, печений перець і трюфельна заправка. Салат, який легко стає головною стравою.",
      "ingredients": "рібай, рукола, вʼялені томати, перець, трюфельна заправка",
      "w": "280г",
      "p": 410,
      "img": "/images/menu/teplyi-salat-z-ribaiem.webp",
      "b": "ПРЕМІУМ",
      "rating": 4.9,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Грецький по-королівськи",
      "d": "Томати черрі, огірок, оливки Каламата, запечений перець і щедрий шмат бринзи. Свіжий, солоний і літній.",
      "ingredients": "томати, огірок, оливки Каламата, бринза, перець",
      "w": "300г",
      "p": 260,
      "img": "/images/menu/hretskyi-po-korolivsky.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Буряковий з козячим сиром",
      "d": "Запечений буряк, козячий сир, горіхи, мед і бальзамічний крем. Мʼяка солодкість і вершкова кислинка.",
      "ingredients": "буряк, козячий сир, горіхи, мед, бальзамік",
      "w": "250г",
      "p": 250,
      "img": "/images/menu/buriakovyi-z-koziachym-syrom.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Салат з креветками та авокадо",
      "d": "Тигрові креветки, авокадо, мікс салату, чері та цитрусова заправка. Легкий морський смак із преміальним настроєм.",
      "ingredients": "креветки, авокадо, салатний мікс, чері, лайм",
      "w": "270г",
      "p": 420,
      "img": "/images/menu/salat-z-krevetkamy-ta-avokado.webp",
      "b": "НОВИНКА",
      "rating": 4.8,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Салат з качиною грудкою",
      "d": "Тепла качина грудка, груша, мікс салату, горіх і соус із чорної смородини. Вишуканий баланс солодкого й димного.",
      "ingredients": "качина грудка, груша, салат, горіх, смородиновий соус",
      "w": "280г",
      "p": 390,
      "img": "/images/menu/salat-z-kachynoiu-hrudkoiu.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Нісуаз з тунцем",
      "d": "Тунець, перепелині яйця, квасоля, картопля, томати й оливки у легкій гірчичній заправці. Свіжо та поживно.",
      "ingredients": "тунець, перепелині яйця, квасоля, картопля, оливки",
      "w": "310г",
      "p": 370,
      "img": "/images/menu/nisoaz-z-tuntsem.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Салат з печеним гарбузом",
      "d": "Гарбуз з печі, фета, шпинат, гарбузове насіння та медово-гірчична заправка. Теплий колір і ніжний смак.",
      "ingredients": "гарбуз, фета, шпинат, насіння, медово-гірчична заправка",
      "w": "260г",
      "p": 240,
      "img": "/images/menu/salat-z-pechenym-harbuzom.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Салат з лососем слабкого посолу",
      "d": "Лосось, крем-сир, огірок, авокадо, салатний мікс і лимонна заправка. Делікатний салат для легкої вечері.",
      "ingredients": "лосось, крем-сир, авокадо, огірок, лимон",
      "w": "260г",
      "p": 410,
      "img": "/images/menu/salat-z-lososem.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Капрезе з моцарелою буфало",
      "d": "Стиглі томати, моцарела буфало, базилік, оливкова олія та крем бальзамік. Мінімалізм, який працює бездоганно.",
      "ingredients": "томати, моцарела буфало, базилік, оливкова олія",
      "w": "270г",
      "p": 310,
      "img": "/images/menu/kapriz-z-bufalo.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ],
  "mangal": [
    {
      "n": "Шашлик «Королівський»",
      "d": "Свиняча шийка маринується добу в травах, цибулі та кефірі. Смажимо на живому вугіллі до соковитої скоринки.",
      "ingredients": "свиняча шийка, цибуля, кефір, карпатські трави",
      "w": "330г",
      "p": 410,
      "img": "/images/menu/shashlyk-korolivskyi.webp",
      "b": "ХІТ",
      "rating": 4.9,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Антрекот на кістці",
      "d": "Соковитий яловичий антрекот із виразним ароматом вугілля. Подаємо з соусом із лісових грибів.",
      "ingredients": "яловичий антрекот, гриби, вершки, зелений перець",
      "w": "520г",
      "p": 650,
      "img": "/images/menu/antrekot-na-kisttsi.webp",
      "b": "ПРЕМІУМ",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Рібай на вугіллі",
      "d": "Мармуруваний рібай із маслом на травах і Maldon-сіллю. Прожарку підбираємо під ваш смак.",
      "ingredients": "рібай, масло з травами, морська сіль, чорний перець",
      "w": "380г",
      "p": 620,
      "img": "/images/menu/ribai-na-vuhilli.webp",
      "b": "ХІТ",
      "rating": 4.9,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Курячі стегна гриль",
      "d": "Ніжні курячі стегна у паприці, часнику та розмарині. Хрустка шкірочка і соковите мʼясо всередині.",
      "ingredients": "курячі стегна, паприка, часник, розмарин",
      "w": "360г",
      "p": 290,
      "img": "/images/menu/kuriachi-stehna-hryl.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Домашні ковбаски з гірчицею",
      "d": "Ковбаски ручної роботи зі свинини та яловичини. Подаємо з зернистою гірчицею і печеним яблуком.",
      "ingredients": "свинина, яловичина, спеції, гірчиця, яблуко",
      "w": "340г",
      "p": 340,
      "img": "/images/menu/domashni-kovbasky.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Баранячі ребра з кінзою",
      "d": "Молода баранина з кмином, кінзою та часником. Порція пахне вогнем і добре тримає смак.",
      "ingredients": "баранячі ребра, кмин, кінза, часник, йогуртовий соус",
      "w": "420г",
      "p": 520,
      "img": "/images/menu/baraniachi-rebra.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Люля-кебаб з яловичини",
      "d": "Соковитий фарш з яловичини з цибулею, кінзою та східними спеціями. Подаємо з лавашем і томатним соусом.",
      "ingredients": "яловичина, цибуля, кінза, спеції, лаваш",
      "w": "300г",
      "p": 330,
      "img": "/images/menu/liulia-kebab-z-ialovychyny.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Свинячі реберця BBQ",
      "d": "Реберця повільного приготування з димним BBQ-глейзом. Мʼясо легко відходить від кістки.",
      "ingredients": "свинячі ребра, BBQ-соус, паприка, мед",
      "w": "480г",
      "p": 470,
      "img": "/images/menu/svyniachi-rebertsia-bbq.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Курча табака",
      "d": "Молоде курча під пресом із часником, аджикою та зеленню. Скоринка хрустка, мʼясо ніжне.",
      "ingredients": "курча, часник, аджика, зелень, вершкове масло",
      "w": "600г",
      "p": 360,
      "img": "/images/menu/kurcha-tabaka.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Овочі на мангалі з бринзою",
      "d": "Баклажан, цукіні, перець, гриби та томати, запечені на решітці. Завершуємо бринзою і зеленню.",
      "ingredients": "баклажан, цукіні, перець, гриби, бринза",
      "w": "320г",
      "p": 260,
      "img": "/images/menu/ovochi-na-manhali.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Асорті мангал «Корона»",
      "d": "Шашлик, реберця, курча, ковбаски та овочі на великій дошці. Страва для компанії, де кожен знайде свій шмат.",
      "ingredients": "шашлик, реберця, курча, ковбаски, овочі гриль",
      "w": "1400г",
      "p": 1450,
      "img": "/images/menu/asorti-mangal-korona.webp",
      "b": "ДЛЯ КОМПАНІЇ",
      "rating": 4.9,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ],
  "vertel": [
    {
      "n": "Ягня на вертелі",
      "d": "Молоде ягня повільно обертається над яблуневими дровами до золотистої скоринки. Подається з аджикою та печеними овочами.",
      "ingredients": "ягня, аджика, яблуневі дрова, печені овочі",
      "w": "8-10кг",
      "p": 6200,
      "img": "/images/menu/iahniatko-na-verteli.webp",
      "b": "РЕЗЕРВ 24Г",
      "rating": 4.9,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Порося на вертелі",
      "d": "Молочне порося з яблуками, розмарином і часником. Святкова страва для великої компанії.",
      "ingredients": "молочне порося, яблука, розмарин, часник",
      "w": "7-9кг",
      "p": 6500,
      "img": "/images/menu/porosia-na-verteli.webp",
      "b": "РЕЗЕРВ 24Г",
      "rating": 4.9,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Качка з апельсинами на вертелі",
      "d": "Ціла качка з апельсином, яблуком і медовою глазурʼю. Скоринка карамельна, мʼясо соковите.",
      "ingredients": "качка, апельсин, яблуко, мед, розмарин",
      "w": "1900г",
      "p": 780,
      "img": "/images/menu/kachka-z-apelsynamy.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Свиняча рулька «Вертел»",
      "d": "Велика рулька з хрусткою скоринкою, тушкованою капустою та гірчицею. Класика для тих, хто любить щедрі порції.",
      "ingredients": "свиняча рулька, капуста, гірчиця, кмин",
      "w": "900г",
      "p": 520,
      "img": "/images/menu/svyniacha-rulka-vertel.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Курча на вертелі",
      "d": "Ціле молоде курча з вершковим маслом, часником і карпатськими травами. Смажиться повільно, лишається дуже ніжним.",
      "ingredients": "курча, масло, часник, карпатські трави",
      "w": "650г",
      "p": 390,
      "img": "/images/menu/kurcha-na-verteli.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Телятина на вертелі",
      "d": "Телячий окіст у червоному вині, часнику та травах. Нарізаємо соковитими слайсами просто перед подачею.",
      "ingredients": "телятина, червоне вино, часник, трави",
      "w": "2500г",
      "p": 2400,
      "img": "/images/menu/teliatyna-na-verteli.webp",
      "b": "РЕЗЕРВ",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Індича грудка на вертелі",
      "d": "Ніжна індича грудка з вершково-гірчичним маринадом і чебрецем. Легка, але святкова страва.",
      "ingredients": "індича грудка, гірчиця, вершки, чебрець",
      "w": "900г",
      "p": 620,
      "img": "/images/menu/indycha-hrudka-na-verteli.webp",
      "b": "НОВИНКА",
      "rating": 4.6,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Бараняча нога з розмарином",
      "d": "Бараняча нога з часником, розмарином і димною скоринкою. Подаємо з йогуртовим соусом та зеленню.",
      "ingredients": "бараняча нога, розмарин, часник, йогуртовий соус",
      "w": "1600г",
      "p": 1680,
      "img": "/images/menu/baraniacha-noha.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Шинка з медовою глазурʼю",
      "d": "Свиняча шинка повільного приготування з медом, гірчицею та спеціями. Добре ріжеться тонкими теплими скибками.",
      "ingredients": "свиняча шинка, мед, гірчиця, спеції",
      "w": "1200г",
      "p": 980,
      "img": "/images/menu/shynka-z-medom.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Перепілки на вертелі",
      "d": "Дві перепілки з лимоном, шавлією та вершковим маслом. Маленька страва з дуже делікатним смаком.",
      "ingredients": "перепілки, лимон, шавлія, вершкове масло",
      "w": "420г",
      "p": 490,
      "img": "/images/menu/perepilky-na-verteli.webp",
      "b": "НОВИНКА",
      "rating": 4.6,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Асорті «Свято на вертелі»",
      "d": "Качка, рулька, курча та шинка з печеними овочами на великій дошці. Рішення для столу, який хоче спробувати все.",
      "ingredients": "качка, рулька, курча, шинка, печені овочі",
      "w": "2600г",
      "p": 2450,
      "img": "/images/menu/asorti-vertel-sviato.webp",
      "b": "ДЛЯ КОМПАНІЇ",
      "rating": 4.9,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ],
  "ryba": [
    {
      "n": "Форель на мангалі",
      "d": "Ціла карпатська форель з лимоном, чебрецем і вершковим маслом. Смажимо на решітці до ніжної золотистої шкірки.",
      "ingredients": "форель, лимон, чебрець, вершкове масло",
      "w": "420г",
      "p": 430,
      "img": "/images/menu/forel-na-manhali.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Стейк сьомги з теріякі",
      "d": "Сьомга у медово-соєвому соусі з кунжутом і лаймом. Мʼяка текстура та яскравий глянець.",
      "ingredients": "сьомга, соєвий соус, мед, кунжут, лайм",
      "w": "260г",
      "p": 520,
      "img": "/images/menu/steik-somhy.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Дорадо з розмарином",
      "d": "Ціла дорадо з розмарином, часником і оливковою олією. Легка морська страва з чистим смаком.",
      "ingredients": "дорадо, розмарин, часник, оливкова олія",
      "w": "430г",
      "p": 470,
      "img": "/images/menu/dorado-z-rozmarynom.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Сибас з базиліком",
      "d": "Сибас на вугіллі з базиліком, лимоном і томатною сальсою. Свіжо, ароматно, без зайвої важкості.",
      "ingredients": "сибас, базилік, лимон, томати, оливкова олія",
      "w": "450г",
      "p": 480,
      "img": "/images/menu/sybas-z-bazylikom.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Осетр з кропом і лимоном",
      "d": "Стейк осетра з кропом, лимоном і білим перцем. Щільне мʼясо з благородним смаком.",
      "ingredients": "осетр, кріп, лимон, білий перець",
      "w": "300г",
      "p": 590,
      "img": "/images/menu/osetr-z-kropom.webp",
      "b": "ПРЕМІУМ",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Тигрові креветки гриль",
      "d": "Великі креветки на шпажці з часниково-вершковим соусом. Подаємо з лаймом і зеленню.",
      "ingredients": "тигрові креветки, часник, вершки, лайм, зелень",
      "w": "280г",
      "p": 540,
      "img": "/images/menu/krevetky-hryl.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Кальмари на вугіллі",
      "d": "Ніжні кальмари з паприкою, лимоном і петрушкою. Швидко обсмажені, тому лишаються мʼякими.",
      "ingredients": "кальмари, паприка, лимон, петрушка",
      "w": "240г",
      "p": 390,
      "img": "/images/menu/kalmary-na-vuhilli.webp",
      "b": "НОВИНКА",
      "rating": 4.6,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Тунець з кунжутом",
      "d": "Стейк тунця з легкою скоринкою з кунжуту, рожевий всередині. Подаємо з соусом понзу.",
      "ingredients": "тунець, кунжут, соус понзу, лайм",
      "w": "240г",
      "p": 560,
      "img": "/images/menu/tuntets-z-kunzhutom.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Судак з овочами гриль",
      "d": "Філе судака з овочами гриль, лимонним маслом і зеленню. Ніжна річкова риба у чистій подачі.",
      "ingredients": "судак, овочі гриль, лимонне масло, зелень",
      "w": "310г",
      "p": 410,
      "img": "/images/menu/sudak-z-ovochamy.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Рибне асорті на решітці",
      "d": "Форель, сьомга, дорадо та креветки на спільній дошці. Для компанії, яка любить морський вибір.",
      "ingredients": "форель, сьомга, дорадо, креветки, лимон",
      "w": "1150г",
      "p": 1650,
      "img": "/images/menu/rybne-asorti.webp",
      "b": "ДЛЯ КОМПАНІЇ",
      "rating": 4.9,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Короп у сметані з грибами",
      "d": "Короп із хрусткою шкіркою, сметанним соусом і печерицями. Домашній смак у ресторанній подачі.",
      "ingredients": "короп, сметана, печериці, зелень",
      "w": "380г",
      "p": 360,
      "img": "/images/menu/korop-u-smetani.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ],
  "garnyry": [
    {
      "n": "Картопля з розмарином",
      "d": "Молода картопля, запечена з розмарином, часником і вершковим маслом. Проста, ароматна й потрібна до мʼяса.",
      "ingredients": "картопля, розмарин, часник, вершкове масло",
      "w": "240г",
      "p": 160,
      "img": "/images/menu/kartoplia-z-rozmarynom.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Банош з бринзою та шкварками",
      "d": "Кукурудзяний банош на вершках з бринзою і хрусткими шкварками. Традиційна страва, яку готуємо дуже ніжною.",
      "ingredients": "кукурудзяна крупа, вершки, бринза, шкварки",
      "w": "280г",
      "p": 230,
      "img": "/images/menu/banosh-z-brynzoiu.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Полента з лісовими грибами",
      "d": "Кремова полента з білими грибами, печерицями та пармезаном. Добре підтримує мʼясо й рибу.",
      "ingredients": "полента, білі гриби, печериці, пармезан",
      "w": "260г",
      "p": 220,
      "img": "/images/menu/polenta-z-hrybamy.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Овочі гриль асорті",
      "d": "Цукіні, баклажан, перець, гриби та томати черрі з оливковою олією. Соковитий гарнір із живого вогню.",
      "ingredients": "цукіні, баклажан, перець, гриби, томати",
      "w": "300г",
      "p": 220,
      "img": "/images/menu/ovochi-hryl-asorti.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Картопля-фрі по-домашньому",
      "d": "Товсті скибки картоплі з хрусткою скоринкою і мʼякою серединою. Подаємо з айолі.",
      "ingredients": "картопля, морська сіль, айолі",
      "w": "220г",
      "p": 150,
      "img": "/images/menu/kartoplia-fri-domashnia.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Кукурудза з маслом і сіллю",
      "d": "Солодка кукурудза з вершковим маслом, копченою паприкою і морською сіллю. Літній смак у будь-який сезон.",
      "ingredients": "кукурудза, вершкове масло, паприка, сіль",
      "w": "1шт",
      "p": 140,
      "img": "/images/menu/kukurudza-z-maslom.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Гречка з грибами та цибулею",
      "d": "Розсипчаста гречка з печерицями, білими грибами та солодкою цибулею. Теплий, домашній гарнір.",
      "ingredients": "гречка, печериці, білі гриби, цибуля",
      "w": "260г",
      "p": 170,
      "img": "/images/menu/hrechka-z-hrybamy.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Тушкована капуста з кмином",
      "d": "Капуста, томлена з кмином, яблуком і легкою кислинкою. Особливо добре до рульки та ковбасок.",
      "ingredients": "капуста, кмин, яблуко, цибуля",
      "w": "250г",
      "p": 150,
      "img": "/images/menu/kapusta-tushkovana.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Пюре з печеним часником",
      "d": "Картопляне пюре на вершках з печеним часником і маслом. Оксамитова текстура без зайвого шуму.",
      "ingredients": "картопля, вершки, печений часник, масло",
      "w": "240г",
      "p": 160,
      "img": "/images/menu/pyure-z-pechenym-chasnykom.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Спаржа з пармезаном",
      "d": "Зелена спаржа на грилі з пармезаном, лимоном і оливковою олією. Легкий преміальний гарнір.",
      "ingredients": "спаржа, пармезан, лимон, оливкова олія",
      "w": "180г",
      "p": 280,
      "img": "/images/menu/sparzha-z-parmezanom.webp",
      "b": "НОВИНКА",
      "rating": 4.7,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Рис з овочами та зеленню",
      "d": "Пухкий рис з морквою, горошком, зеленню і краплею вершкового масла. Нейтральний гарнір для риби та птиці.",
      "ingredients": "рис, морква, горошок, зелень, масло",
      "w": "230г",
      "p": 150,
      "img": "/images/menu/ris-z-ovochamy.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ],
  "napoi": [
    {
      "n": "Домашнє вино «Ізабелла»",
      "d": "Легке місцеве вино з фруктовим ароматом і мʼяким післясмаком. Подаємо охолодженим до закусок і мʼяса.",
      "ingredients": "виноград Ізабелла",
      "w": "500мл",
      "p": 290,
      "img": "/images/menu/domashnie-vyno-izabella.webp",
      "b": "МІСЦЕВЕ",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Медовуха карпатська",
      "d": "Домашня медовуха на гірських травах і натуральному меді. Легка, ароматна, з теплим квітковим смаком.",
      "ingredients": "мед, гірські трави, вода, дріжджова культура",
      "w": "500мл",
      "p": 240,
      "img": "/images/menu/medovukha-karpatska.webp",
      "b": "ХІТ",
      "rating": 4.8,
      "isHit": true,
      "isNew": false,
      "active": true
    },
    {
      "n": "Паленка сливова",
      "d": "Традиційна сливова паленка з чистим фруктовим ароматом. Подається добре охолодженою.",
      "ingredients": "сливовий дистилят",
      "w": "50мл",
      "p": 110,
      "img": "/images/menu/palenka-slyvova.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Крафтове темне пиво",
      "d": "Нефільтроване темне пиво місцевої броварні з карамельними й хлібними нотами. Добре до реберець.",
      "ingredients": "ячмінний солод, хміль, дріжджі",
      "w": "500мл",
      "p": 140,
      "img": "/images/menu/kraftove-pyvo-temne.webp",
      "b": "",
      "rating": 4.6,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Лимонад малина-базилік",
      "d": "Свіжа малина, базилік, лимон і газована вода. Яскравий безалкогольний напій із легкою травʼяною нотою.",
      "ingredients": "малина, базилік, лимон, газована вода",
      "w": "500мл",
      "p": 150,
      "img": "/images/menu/lymonad-malyna-bazylik.webp",
      "b": "НОВИНКА",
      "rating": 4.7,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Карпатський травʼяний чай",
      "d": "Збір чебрецю, мʼяти, звіробою та липи. Подаємо з медом, щоб вечір став теплішим.",
      "ingredients": "чебрець, мʼята, звіробій, липа, мед",
      "w": "450мл",
      "p": 120,
      "img": "/images/menu/karpatskyi-chai.webp",
      "b": "",
      "rating": 4.8,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Глінтвейн зимовий",
      "d": "Гаряче вино з корицею, гвоздикою, апельсином і медом. Напій, що пахне святом.",
      "ingredients": "червоне вино, кориця, гвоздика, апельсин, мед",
      "w": "300мл",
      "p": 180,
      "img": "/images/menu/hlynvtein-zymovyi.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Узвар із сухофруктів",
      "d": "Домашній узвар із груші, яблука, чорносливу та меду. Насичений, але не надто солодкий.",
      "ingredients": "сушені яблука, груша, чорнослив, мед",
      "w": "500мл",
      "p": 110,
      "img": "/images/menu/uzvar-z-sukhofruktiv.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Мінеральна вода преміум",
      "d": "Природна мінеральна вода з мʼяким смаком. Є негазована або газована.",
      "ingredients": "мінеральна вода",
      "w": "500мл",
      "p": 80,
      "img": "/images/menu/moroshynska-premium.webp",
      "b": "",
      "rating": 4.5,
      "isHit": false,
      "isNew": false,
      "active": true
    },
    {
      "n": "Еспресо-тонік з апельсином",
      "d": "Подвійний еспресо, тонік, апельсинова цедра та лід. Освіжає після щедрої трапези.",
      "ingredients": "еспресо, тонік, апельсин, лід",
      "w": "300мл",
      "p": 150,
      "img": "/images/menu/espresso-tonik.webp",
      "b": "НОВИНКА",
      "rating": 4.6,
      "isHit": false,
      "isNew": true,
      "active": true
    },
    {
      "n": "Обліпиховий чай з медом",
      "d": "Гарячий чай з обліпихою, апельсином, імбиром і медом. Кисло-солодкий, ароматний і дуже зігрівальний.",
      "ingredients": "обліпиха, апельсин, імбир, мед",
      "w": "450мл",
      "p": 140,
      "img": "/images/menu/oblipykhovyi-chai.webp",
      "b": "",
      "rating": 4.7,
      "isHit": false,
      "isNew": false,
      "active": true
    }
  ]
};

const DEFAULT_CAT_LABELS = Object.freeze({"salaty":"Салати","mangal":"🔥 Мангал","vertel":"🐑 Вертел","ryba":"Риба","zakusky":"Закуски","garnyry":"Гарніри","napoi":"Напої"});
const CAT_LABELS = {...DEFAULT_CAT_LABELS};

// Static fallback reviews (always shown)
const STATIC_REVIEWS = [
  {s:5,t:"Порося на вертелі — це просто щось неймовірне. Хрустяча скоринка, ніжне м'ясо... Обов'язково повернемося!",a:"Оксана Ковальчук",ag:"2 тижні тому",i:"О"},
  {s:5,t:"Рібай на кістці — найкращий стейк в Україні. Прожарку виконали ідеально medium-rare. Вино місцеве теж чудове!",a:"Василь Петренко",ag:"1 місяць тому",i:"В"},
  {s:5,t:"Корпоратив організували на вищому рівні. Ягня на вертелі зробило всіх щасливими!",a:"Маріанна Гаврилів",ag:"3 тижні тому",i:"М"},
  {s:5,t:"Форель на мангалі з карпатськими травами — смак, який не забудеш. Запах диму — неймовірний!",a:"Тарас Мельник",ag:"5 днів тому",i:"Т"},
  {s:5,t:"Медовуха і шашлик «Королівський» — ідеальний дует. Тепер їдемо спеціально!",a:"Андрій та Наталя",ag:"2 місяці тому",i:"А"},
  {s:5,t:"Хрестини нашого сина пройшли ідеально. Декор, банош, ковбаски — гості в захваті!",a:"Іванна Романів",ag:"1 місяць тому",i:"І"},
];

// Demo names for test bookings
const DEMO_NAMES = ['Оксана Ковальчук','Василь Мельник','Тарас Бойко','Маріанна Гаврилів','Андрій Лисенко'];
const DEMO_OCCS  = ['День народження','Вечеря','Романтична вечеря','Корпоратив','Хрестини'];

/* ─── Legacy helpers kept non-persistent; Supabase is the source of truth. ─── */
const LS = {
  get: (k, d) => d,
  set: (k, v) => {},
};

/* ─── Get current menu (admin edits override default) ─── */
function getMenu() { return LS.get('menu', DEFAULT_MENU); }


/* ═══════════════════════════════════════════════════════
   AUTH.JS — Admin auth + Phone auth + Session management
═══════════════════════════════════════════════════════ */

// Legacy panel helpers are kept for older inline code paths; real auth is server-backed below.
function getAdminCreds() { return { login: 'admin' }; }

// Current phone user
let phoneUser = LS.get('phone_user', null);

// Legacy auth functions are overridden by the Supabase/Vercel layer below.
function isAdminLoggedIn() { return false; }

// OTP flow state
let otpCode = '', otpTimer = null;

// Auth tab (phone / admin)
let currentAuthTab = 'phone';

/* ── Switch auth tab ── */
function switchAuthTab(tab) {
  currentAuthTab = tab;
  document.getElementById('auth-phone-tab').style.display = tab === 'phone' ? 'block' : 'none';
  document.getElementById('auth-admin-tab').style.display = tab === 'admin' ? 'block' : 'none';
  // Update tab button styles
  const phoneBtn = document.getElementById('tab-phone-btn');
  const adminBtn = document.getElementById('tab-admin-btn');
  phoneBtn.style.color = tab === 'phone' ? 'var(--gold)' : '#6a5040';
  phoneBtn.style.borderBottom = tab === 'phone' ? '2px solid var(--gold)' : '2px solid transparent';
  adminBtn.style.color = tab === 'admin' ? 'var(--gold)' : '#6a5040';
  adminBtn.style.borderBottom = tab === 'admin' ? '2px solid var(--gold)' : '2px solid transparent';
}

/* ── Admin login ── */
function doAdminLogin() {
  openAuth();
}

/* ── Admin logout ── */
function adminLogout() {
  switchToPublic();
  updatePublicAuthUI();
}

/* ── Phone OTP ── */
function sendOTP() {
  const ph = document.getElementById('a-ph').value.trim();
  if (!ph || ph.length < 9) { showAErr('Введіть правильний номер телефону'); return; }
  otpCode = String(Math.floor(100000 + Math.random() * 900000));
  document.getElementById('a-s1').style.display = 'none';
  document.getElementById('a-s2').style.display = 'block';
  document.getElementById('a-ph-show').textContent = ph;
  document.getElementById('o0').focus();
  startOtpTimer();
  toast('📱 SMS відправлено! (демо: консоль або 000000)');
}
function startOtpTimer() {
  let s = 60;
  document.getElementById('rsnd-tmr').style.display = 'inline';
  document.getElementById('rsnd-btn').style.display = 'none';
  clearInterval(otpTimer);
  otpTimer = setInterval(() => {
    s--;
    document.getElementById('tmr').textContent = s;
    if (s <= 0) { clearInterval(otpTimer); document.getElementById('rsnd-tmr').style.display = 'none'; document.getElementById('rsnd-btn').style.display = 'inline'; }
  }, 1000);
}
function resendOTP() { otpCode = String(Math.floor(100000 + Math.random() * 900000)); startOtpTimer(); toast('📱 Новий код надіслано!'); }
function otpIn(i) {
  const v = document.getElementById('o'+i).value;
  if (v && i < 5) document.getElementById('o'+(i+1)).focus();
  const full = Array.from({length:6}, (_,x) => document.getElementById('o'+x).value).join('');
  if (full.length === 6) setTimeout(verOTP, 150);
}
function otpKey(e, i) { if (e.key === 'Backspace' && !document.getElementById('o'+i).value && i > 0) document.getElementById('o'+(i-1)).focus(); }
function verOTP() {
  const entered = Array.from({length:6}, (_,i) => document.getElementById('o'+i).value).join('');
  if (entered === otpCode || entered === '000000') {
    phoneUser = { phone: document.getElementById('a-ph').value.trim(), name: '' };
    LS.set('phone_user', phoneUser);
    updatePublicAuthUI();
    closeAuth();
    toast('✓ Ви успішно увійшли!');
  } else {
    document.getElementById('o-err').textContent = 'Невірний код. Спробуйте ще раз.';
    document.getElementById('o-err').style.display = 'block';
    Array.from({length:6}, (_,i) => { document.getElementById('o'+i).value = ''; });
    document.getElementById('o0').focus();
  }
}
function backPhone() { document.getElementById('a-s2').style.display = 'none'; document.getElementById('a-s1').style.display = 'block'; clearInterval(otpTimer); }
function showAErr(m) { const e = document.getElementById('a-err'); e.textContent = m; e.style.display = 'block'; setTimeout(() => e.style.display = 'none', 4000); }

function signOut() {
  phoneUser = null;
  updatePublicAuthUI();
  document.getElementById('nav-dd').style.display = 'none';
  toast('Ви вийшли');
}

/* ── Auth modal ── */
function openAuth() {
  document.getElementById('auth-m').classList.add('open');
  document.body.style.overflow = 'hidden';
  switchAuthTab('phone');
}
function closeAuth() {
  document.getElementById('auth-m').classList.remove('open');
  document.body.style.overflow = '';
  clearInterval(otpTimer);
}
document.getElementById('auth-m').addEventListener('click', e => { if (e.target === document.getElementById('auth-m')) closeAuth(); });


/* ═══════════════════════════════════════════════════════
   APP.JS — View switching, UI, menu, reviews, booking
═══════════════════════════════════════════════════════ */

/* ── VIEW SWITCHING ── */

// Switch to admin panel
function switchToAdmin() {
  if (!isAdminLoggedIn()) { openAuth(); switchAuthTab('admin'); return; }
  document.getElementById('public-view').style.display = 'none';
  document.getElementById('admin-view').style.display = 'block';
  document.body.style.overflow = 'auto';
  // Push URL state so back button works naturally
  history.pushState({ view: 'admin' }, '', '#admin');
  initAdminPanel();
}

// Switch back to public site
function switchToPublic() {
  document.getElementById('admin-view').style.display = 'none';
  document.getElementById('public-view').style.display = 'block';
  history.pushState({ view: 'public' }, '', '#');
}

// Handle browser back/forward
window.addEventListener('popstate', e => {
  if (window.location.hash === '#admin' && isAdminLoggedIn()) {
    document.getElementById('public-view').style.display = 'none';
    document.getElementById('admin-view').style.display = 'block';
  } else {
    document.getElementById('admin-view').style.display = 'none';
    document.getElementById('public-view').style.display = 'block';
  }
});

/* ── UPDATE PUBLIC NAV UI ── */
function updatePublicAuthUI() {
  const mad = document.getElementById('mob-admin-btn');
  const nab = document.getElementById('nav-admin-btn');
  const wr  = document.getElementById('wr-wrap');
  const rp  = document.getElementById('rl-prompt');

  if (nab) nab.style.display = 'block';
  if (mad) mad.style.display = 'block';
  if (wr)  wr.style.display = 'none';
  if (rp)  rp.style.display = 'block';
  const banner = document.getElementById('bk-banner');
  const guest = document.getElementById('bk-guest');
  if (banner) banner.style.display = 'none';
  if (guest) guest.style.display = 'none';
}

/* ── NAVBAR ── */
function toggleMob() {
  const nav = document.getElementById('mob-nav');
  if (nav) nav.style.display = nav.style.display === 'none' ? 'block' : 'none';
}
function closeMob()  {
  const nav = document.getElementById('mob-nav');
  if (nav) nav.style.display = 'none';
}
function toggleDD()  { const dd = document.getElementById('nav-dd'); if (dd) dd.style.display = dd.style.display === 'none' ? 'block' : 'none'; }

/* ── OVERLAY PAGES ── */
function openPage(name) {
  document.getElementById('ovl').style.display = 'block';
  document.body.style.overflow = 'hidden';
  ['gallery','about'].forEach(p => document.getElementById('pg-'+p).style.display = p === name ? 'block' : 'none');
  document.getElementById('ovl').scrollTop = 0;
}
function closePage() { document.getElementById('ovl').style.display = 'none'; document.body.style.overflow = ''; }

/* ── PUBLIC MENU RENDER ── */
function swTab(cat, btn) {
  document.querySelectorAll('.mt').forEach(b => b.classList.remove('on'));
  if (btn) btn.classList.add('on');
  renderPublicMenu(cat);
}
function showFullMenu() {
  document.querySelectorAll('.mt').forEach(b => b.classList.remove('on'));
  renderPublicMenu('all');
}
function renderPublicMenu(cat) {
  const items = getMenu()[cat] || [];
  const g = document.getElementById('mgrid');
  safeSetHTML(g, items.map(it => `
    <div class="mc">
      ${it.b ? `<div class="fbg">${it.b}</div>` : ''}
      <div class="mc-iw"><img class="mc-img" src="${it.img||''}" alt="${esc(it.n)}" loading="lazy" onerror="this.parentElement.style.display='none'"/></div>
      <div class="mc-bd">
        <h3 class="mc-nm">${esc(it.n)}</h3>
        <p class="mc-dc">${esc(it.d)}</p>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="mc-wt">${esc(it.w)}</span>
          <span class="mc-pr">${it.p.toLocaleString()} грн</span>
        </div>
      </div>
    </div>`).join(''));
  // Stagger entrance animation
  g.querySelectorAll('.mc').forEach((c,i) => {
    c.style.opacity = '0'; c.style.transform = 'translate3d(0,20px,0)';
    c.style.transition = `opacity .5s ease ${i*.05}s, transform .5s ease ${i*.05}s`;
    setTimeout(() => { c.style.opacity = '1'; c.style.transform = 'translate3d(0,0,0)'; }, 50 + i*50);
    setTimeout(() => { c.style.opacity = ''; c.style.transform = ''; c.style.transition = ''; }, 650 + i*50);
  });
}

/* ── REVIEWS ── */
let selectedStars = 5;
function setSt(n) { selectedStars = n; document.querySelectorAll('.sb').forEach(b => b.classList.toggle('on', +b.dataset.v <= n)); }
function renderPublicReviews() {
  const saved = LS.get('reviews', []);
  const all   = [...STATIC_REVIEWS, ...saved.map(r => ({...r, i:(r.a||'?').charAt(0).toUpperCase()}))];
  safeSetHTML(document.getElementById('rev-grid'), all.map(r => `
    <div class="rc rv">
      <div style="color:var(--gold);letter-spacing:.1em;font-size:1rem">${'★'.repeat(r.s||5)}${'☆'.repeat(5-(r.s||5))}</div>
      <p style="font-size:.97rem;line-height:1.75;color:var(--creamy);font-style:italic;margin:12px 0">"${esc(r.t)}"</p>
      <div style="display:flex;align-items:center;gap:10px">
        <div style="width:34px;height:34px;border-radius:50%;background:var(--burg);border:1.5px solid rgba(212,175,55,.3);display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-size:.8rem;color:var(--gold);flex-shrink:0">${r.i||'?'}</div>
        <div><p style="font-family:'Playfair Display',serif;font-size:.86rem;color:var(--cream)">${esc(r.a||'Гість')}</p><p style="font-size:.74rem;color:#5a4030">${r.ag||''}</p></div>
      </div>
    </div>`).join(''));
  initReveal();
}
function subRev() {
  if (!phoneUser) { toast('Додавання відгуків налаштуємо окремо'); return; }
  const txt = document.getElementById('rv-txt').value.trim();
  if (!txt) { toast('Напишіть текст відгуку'); return; }
  const saved = LS.get('reviews', []);
  saved.unshift({ s: selectedStars, t: txt, a: phoneUser.name||phoneUser.phone, ag:'щойно' });
  LS.set('reviews', saved);
  document.getElementById('rv-txt').value = '';
  renderPublicReviews();
  toast('✓ Дякуємо за відгук!');
}

/* ── BOOKING ── */
function fillBookingForm() {
  if (!phoneUser) return;
  const p = document.getElementById('b-p'), n = document.getElementById('b-n');
  if (p && phoneUser.phone) p.value = phoneUser.phone;
  if (n && phoneUser.name)  n.value = phoneUser.name;
  document.getElementById('bk-banner').style.display = 'flex';
  document.getElementById('bk-guest').style.display  = 'none';
  document.getElementById('bk-nm').textContent = '👋 ' + (phoneUser.name || phoneUser.phone);
}
function subBook(e) {
  e.preventDefault();
  const bk = {
    id: Date.now(), status: 'new',
    name:    document.getElementById('b-n').value.trim(),
    phone:   document.getElementById('b-p').value.trim(),
    date:    document.getElementById('b-d').value,
    time:    document.getElementById('b-t').value,
    guests:  document.getElementById('b-g').value,
    occasion:'', comment: document.getElementById('b-c').value.trim(),
    created: new Date().toISOString(),
  };
  const arr = LS.get('bookings', []); arr.push(bk); LS.set('bookings', arr);
  document.getElementById('bk-ok').style.display = 'block';
  e.target.reset();
  if (phoneUser) fillBookingForm();
  toast('✓ Бронювання прийнято!');
  setTimeout(() => document.getElementById('bk-ok').style.display = 'none', 300000);
}

/* ── EMBERS ── */
function buildEmbers() {
  const c = document.getElementById('embers'); if (!c) return;
  for (let i=0; i<16; i++) {
    const el = document.createElement('div'); el.className='em';
    const sz=2+Math.random()*3, x=Math.random()*100, delay=Math.random()*8, dur=4+Math.random()*6, dr=(Math.random()-.5)*80;
    el.style.cssText=`width:${sz}px;height:${sz}px;left:${x}%;bottom:${10+Math.random()*25}%;background:${Math.random()>.5?'#D4AF37':'#C44A1F'};--dr:${dr}px;animation-duration:${dur}s;animation-delay:${delay}s`;
    c.appendChild(el);
  }
}

/* ── SCROLL REVEAL ── */
function initReveal() {
  const obs = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), {threshold:.08, rootMargin:'0px 0px -30px 0px'});
  document.querySelectorAll('.rv,.rl,.rr').forEach(el => obs.observe(el));
}

/* ── RESPONSIVE ── */
function fixLayout() {
  const w = window.innerWidth;
  const deskLinks = document.getElementById('desk-links');
  const mobileLinks = document.getElementById('mobile-top-links');
  const deskBook = document.getElementById('desk-book');
  const burger = document.getElementById('brg');
  const mobileDrawer = document.getElementById('mob-nav');
  if (deskLinks) deskLinks.style.display = w < 768 ? 'none' : 'flex';
  if (mobileLinks) mobileLinks.style.display = w < 768 ? 'grid' : 'none';
  if (deskBook) deskBook.style.display = 'none';
  if (burger) burger.style.display = 'none';
  if (mobileDrawer) mobileDrawer.style.display = 'none';
  const cg = document.getElementById('contact-grid');
  if (cg) cg.style.gridTemplateColumns = w < 768 ? '1fr' : '1fr 1fr';
}


/* ═══════════════════════════════════════════════════════
   ADMIN PANEL LOGIC
═══════════════════════════════════════════════════════ */

let admMenuCat = 'mangal';

/* ── Init admin panel ── */
function initAdminPanel() {
  document.getElementById('sb-user').textContent = '👤 ' + getAdminCreds().login;
  document.getElementById('today-lbl').textContent = new Date().toLocaleDateString('uk-UA', {weekday:'long',year:'numeric',month:'long',day:'numeric'});
  renderDashboard();
  updateNewBadge();
}

/* ── Section switching ── */
function showAdmSec(name, btn) {
  document.querySelectorAll('.asec').forEach(s => s.classList.remove('on'));
  document.querySelectorAll('.slink').forEach(b => b.classList.remove('on'));
  document.getElementById('sec-'+name).classList.add('on');
  if (btn) btn.classList.add('on');
  if (name === 'bookings') renderAdmBookings();
  if (name === 'reviews')  renderAdmReviews();
  if (name === 'menu')     { renderAdmCategoryLabels(); renderAdmMenuTabs(); renderAdmMenuItems(); }
  if (name === 'dashboard') renderDashboard();
  if (isAdminLoggedIn()) {
    refreshActiveAdminSection();
    startAdminPolling();
  }
}

/* ── Badge ── */
function updateNewBadge() {
  const n = LS.get('bookings',[]).filter(b=>b.status==='new').length;
  const nb = document.getElementById('nb-bk');
  if (n > 0) { nb.textContent = n; nb.style.display = 'inline'; } else nb.style.display = 'none';
}

/* ── Dashboard ── */
function renderDashboard() {
  const bk = LS.get('bookings', []);
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('ds-new').textContent = bk.filter(b=>b.status==='new').length;
  document.getElementById('ds-tod').textContent = bk.filter(b=>b.date===today).length;
  document.getElementById('ds-con').textContent = bk.filter(b=>b.status==='confirmed').length;
  const changeCounter = document.getElementById('ds-change');
  if (changeCounter) changeCounter.textContent = bk.filter(b=>b.status==='changes_pending').length;
  updateNewBadge();
}

/* ── All bookings ── */
function renderAdmBookings() {
  const filter = document.getElementById('bk-filter').value;
  let bk = LS.get('bookings',[]).reverse();
  if (filter) bk = bk.filter(b=>b.status===filter);
  const tb = document.getElementById('bk-body'), em = document.getElementById('bk-empty');
  if (!bk.length) { safeSetHTML(tb, ''); em.style.display='block'; return; }
  em.style.display = 'none';
  safeSetHTML(tb, bk.map((b,i) => `
    <tr onclick="openBkDetail('${b.id}')">
      <td style="font-size:.72rem;color:#5a4030">#${String(i+1).padStart(3,'0')}</td>
      <td style="${b.status==='new'?'font-weight:600':''}">${esc(b.name||'—')}</td>
      <td style="font-size:.82rem">${esc(b.phone||'—')}</td>
      <td>${fmtD(b.date)} ${b.time||''}</td>
      <td>${esc(b.guests||'')}</td>
      <td style="font-size:.82rem">${esc(b.occasion||'—')}</td>
      <td style="font-size:.82rem;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(b.comment||'')}">${esc(b.comment||'—')}</td>
      <td><span class="sn sn-${b.status||'new'}">${stLbl(b.status)}</span></td>
      <td style="white-space:nowrap">
        ${(b.status || 'pending') === 'pending' || b.status === 'new' ? `<button onclick="event.stopPropagation();setStatus('${b.id}','confirmed');renderAdmBookings()" class="bo" style="font-size:.54rem;padding:3px 8px;margin-right:3px">✓</button><button onclick="event.stopPropagation();delBooking('${b.id}');renderAdmBookings()" style="background:rgba(80,40,40,.15);border:1px solid rgba(80,40,40,.25);color:#9a5050;padding:3px 8px;cursor:pointer;font-family:'Cinzel',serif;font-size:.54rem">✗</button>`:''}
      </td>
    </tr>`).join(''));
  updateNewBadge();
}

/* ── Set booking status ── */
function setStatus(id, st) {
  const bk = LS.get('bookings', []);
  const i = bk.findIndex(b => b.id == id);
  if (i >= 0) { bk[i].status = st; LS.set('bookings', bk); }
  renderDashboard(); renderAdmBookings(); updateNewBadge();
  toast(st==='confirmed'?'✓ Схвалено':'Статус оновлено');
}
/* ── Booking detail modal ── */
function openBkDetail(id) {
  const b = LS.get('bookings',[]).find(x=>x.id==id); if(!b) return;
  safeSetHTML(document.getElementById('bk-detail'), `
    <div style="display:flex;flex-direction:column;gap:0">
      ${dr('👤 Гість',    esc(b.name||'—'))}
      ${dr('📞 Телефон',  `<a href="tel:${b.phone}" style="color:var(--gold)">${esc(b.phone||'—')}</a>`)}
      ${dr('📅 Дата',     fmtD(b.date))}
      ${dr('🕐 Час',      b.time||'—')}
      ${dr('👥 Людей',    esc(b.guests||'—'))}
      ${b.occasion ? dr('🎉 Привід', esc(b.occasion)) : ''}
      ${b.comment  ? dr('💬 Коментар', `<em style="color:#9a8060">${esc(b.comment)}</em>`) : ''}
      ${dr('📊 Статус',   `<span class="sn sn-${b.status||'new'}">${stLbl(b.status)}</span>`)}
      ${dr('🕒 Заявка',   new Date(b.created||Date.now()).toLocaleString('uk-UA'))}
    </div>`);
  safeSetHTML(document.getElementById('bk-actions'), `
    ${b.status!=='confirmed' ? `<button onclick="setStatus('${b.id}','confirmed');closeBkModal()" class="bg" style="flex:1;justify-content:center;padding:10px">✓ Схвалити</button>` : ''}
    ${(b.status || 'pending') === 'pending' || b.status === 'new' ? `<button onclick="delBooking('${b.id}');closeBkModal()" style="background:rgba(80,40,40,.12);border:1px solid rgba(80,40,40,.25);color:#9a5050;padding:10px 16px;cursor:pointer;font-family:'Cinzel',serif;font-size:.6rem;letter-spacing:.1em;flex:1;text-align:center">✗ Видалити</button>` : '<span style="color:#6a5040;font-size:.82rem">Схвалене бронювання зберігається 7 днів</span>'}`);
  document.getElementById('bk-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeBkModal() { document.getElementById('bk-modal').classList.remove('open'); document.body.style.overflow = ''; }
document.getElementById('bk-modal').addEventListener('click', e => { if (e.target === document.getElementById('bk-modal')) closeBkModal(); });
function dr(l,v) { return `<div class="dm-row"><span style="font-size:.78rem;color:#6a5040;white-space:nowrap;margin-right:12px">${l}</span><span style="font-size:.88rem;color:var(--creamy);text-align:right">${v}</span></div>`; }

/* ── CSV export ── */
function exportCSV() {
  const bk = LS.get('bookings',[]); if (!bk.length) { toast('Немає бронювань'); return; }
  const h = ['ID','Ім\'я','Телефон','Дата','Час','Людей','Привід','Коментар','Статус','Дата заявки'];
  const rows = bk.map(b=>[b.id,b.name||'',b.phone||'',b.date||'',b.time||'',b.guests||'',b.occasion||'',b.comment||'',stLbl(b.status),b.created||'']);
  const csv = [h,...rows].map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
  const a = document.createElement('a'); a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv); a.download='bookings.csv'; a.click();
}

/* ── Admin menu editor ── */
function renderAdmMenuTabs() {
  safeSetHTML(document.getElementById('adm-menu-tabs'), Object.entries(CAT_LABELS).map(([k,v]) =>
    `<button onclick="swAdmMenuCat('${k}')" style="padding:6px 14px;border:1px solid ${k===admMenuCat?'var(--gold)':'rgba(212,175,55,.2)'};background:${k===admMenuCat?'rgba(212,175,55,.1)':'transparent'};color:${k===admMenuCat?'var(--gold)':'#7a5a40'};cursor:pointer;font-family:'Cinzel',serif;font-size:.56rem;letter-spacing:.1em;text-transform:uppercase;transition:all .2s">${v}</button>`
  ).join(''));
}
function swAdmMenuCat(c) { admMenuCat=c; renderAdmMenuTabs(); renderAdmMenuItems(); }
function renderAdmMenuItems() {
  const menu  = getMenu();
  const items = menu[admMenuCat] || [];
  const list  = document.getElementById('adm-menu-list');
  if (!items.length) { safeSetHTML(list, '<p style="color:#4a3520;font-style:italic;text-align:center;padding:16px">Немає страв</p>'); return; }
  safeSetHTML(list, items.map((it,i) => `
    <div class="me-row">
      <span style="font-size:.7rem;color:#4a3020;min-width:22px">${i+1}</span>
      <input class="me-inp" type="text" value="${esc(it.n)}" onchange="updMenuItem(${i},'n',this.value)" style="flex:1.5;min-width:60px" placeholder="Назва"/>
      <input class="me-inp" type="text" value="${esc(it.d)}" onchange="updMenuItem(${i},'d',this.value)" style="flex:2;min-width:60px" placeholder="Опис"/>
      <input class="me-inp" type="text" value="${esc(it.w)}" onchange="updMenuItem(${i},'w',this.value)" style="width:65px" placeholder="Вага"/>
      <input class="me-inp" type="number" value="${it.p}" onchange="updMenuItem(${i},'p',+this.value)" style="width:70px;text-align:right" placeholder="Ціна"/>
      <span style="font-size:.7rem;color:#5a4030;flex-shrink:0">грн</span>
      <button onclick="delMenuItem(${i})" style="background:rgba(196,74,31,.1);border:1px solid rgba(196,74,31,.2);color:var(--fire);padding:4px 8px;cursor:pointer;font-size:.85rem;flex-shrink:0">×</button>
    </div>`).join(''));
}
function updMenuItem(i,f,v) {
  const menu = getMenu(); if (!menu[admMenuCat]) return;
  menu[admMenuCat][i][f] = v; LS.set('menu', menu);
  // Live-update public menu if on same page
  renderPublicMenu(admMenuCat);
}
function delMenuItem(i) {
  if (!confirm('Видалити страву?')) return;
  const menu = getMenu(); menu[admMenuCat].splice(i,1); LS.set('menu', menu);
  renderAdmMenuItems();
}
function addMenuItem() {
  const menu = getMenu(); if (!menu[admMenuCat]) menu[admMenuCat]=[];
  menu[admMenuCat].push({n:'Нова страва',d:'Опис страви',w:'—',p:200,img:'',b:''});
  LS.set('menu',menu); renderAdmMenuItems();
}
function resetMenuToDefault() {
  if (!confirm('Повернути стандартне меню? Всі зміни будуть втрачені.')) return;
  LS.set('menu', DEFAULT_MENU); renderAdmMenuItems(); renderPublicMenu(admMenuCat); toast('✓ Меню скинуто до початкового');
}

/* ── Admin reviews ── */
function renderAdmReviews() {
  const rv = LS.get('reviews',[]);
  const rl = document.getElementById('adm-rv-list'), em = document.getElementById('adm-rv-empty'), rc = document.getElementById('rv-cnt');
  rc.textContent = rv.length + ' відгуків';
  if (!rv.length) { safeSetHTML(rl, ''); em.style.display='block'; return; }
  em.style.display = 'none';
  safeSetHTML(rl, rv.map((r,i) => `
    <div style="background:rgba(255,255,255,.02);border:1px solid rgba(212,175,55,.08);padding:14px 16px;margin-bottom:9px;display:flex;gap:14px;align-items:flex-start;transition:border-color .3s" onmouseover="this.style.borderColor='rgba(212,175,55,.22)'" onmouseout="this.style.borderColor='rgba(212,175,55,.08)'">
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          <span style="color:var(--gold);font-size:.88rem">${'★'.repeat(r.s||5)}${'☆'.repeat(5-(r.s||5))}</span>
          <span style="font-family:'Playfair Display',serif;font-size:.88rem;color:var(--cream)">${esc(r.a||'Гість')}</span>
          <span style="font-size:.72rem;color:#4a3020">${r.ag||''}</span>
        </div>
        <p style="font-size:.88rem;color:#9a8060;font-style:italic">"${esc(r.t)}"</p>
      </div>
      <button onclick="delReview(${i})" style="background:none;border:none;color:#4a3020;cursor:pointer;font-size:1rem;flex-shrink:0;transition:color .3s" onmouseover="this.style.color='var(--fire)'" onmouseout="this.style.color='#4a3020'" title="Видалити">🗑️</button>
    </div>`).join(''));
}
function delReview(i) {
  if (!confirm('Видалити відгук?')) return;
  const rv = LS.get('reviews',[]); rv.splice(i,1); LS.set('reviews',rv); renderAdmReviews(); renderPublicReviews(); toast('Відгук видалено');
}
function clearAllReviews() { if (!confirm('Видалити ВСІ відгуки?')) return; LS.set('reviews',[]); renderAdmReviews(); renderPublicReviews(); toast('✓ Відгуки видалено'); }
function clearAllBookings() { if (!confirm('Видалити ВСІ бронювання?')) return; LS.set('bookings',[]); renderDashboard(); renderAdmBookings(); updateNewBadge(); toast('✓ Бронювання видалено'); }

/* ── Settings ── */
function saveRestSettings() {
  const s = { name:document.getElementById('s-name').value, phone:document.getElementById('s-phone').value, instagram:document.getElementById('s-ig').value, address:document.getElementById('s-addr').value };
  LS.set('rest_settings',s); toast('✓ Налаштування збережено!');
}
async function changeAdminPass() {
  const nl = document.getElementById('s-login').value.trim();
  const current = document.getElementById('s-current-pw').value;
  const p1 = document.getElementById('s-pw1').value;
  const p2 = document.getElementById('s-pw2').value;
  const msg = document.getElementById('pw-msg');
  if (!current) { msg.style.color='#e07040'; msg.textContent='Введіть поточний пароль'; msg.style.display='block'; return; }
  if (!nl) { msg.style.color='#e07040'; msg.textContent='Введіть логін адміністратора'; msg.style.display='block'; return; }
  if (!p1) { msg.style.color='#e07040'; msg.textContent='Введіть новий пароль'; msg.style.display='block'; return; }
  if (p1 !== p2) { msg.style.color='#e07040'; msg.textContent='Паролі не збігаються'; msg.style.display='block'; return; }
  if (p1.length < 8) { msg.style.color='#e07040'; msg.textContent='Мінімум 8 символів'; msg.style.display='block'; return; }
  if (!/\p{L}/u.test(p1) || !/\d/.test(p1)) { msg.style.color='#e07040'; msg.textContent='Пароль має містити літери та цифри'; msg.style.display='block'; return; }
  msg.style.color='#8a7058'; msg.textContent='Зберігаю...'; msg.style.display='block';
  try {
    const data = await rrApi('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({ username: nl, currentPassword: current, newPassword: p1, confirmPassword: p2 })
    });
    rrSaveSession(data.user, data.token);
    updatePublicAuthUI();
    document.getElementById('sb-user').textContent = '👤 ' + data.user.username;
    document.getElementById('s-current-pw').value = '';
    document.getElementById('s-pw1').value = '';
    document.getElementById('s-pw2').value = '';
    msg.style.color='#50c080'; msg.textContent='✓ Логін і пароль оновлено безпечно'; msg.style.display='block';
  } catch (error) {
    msg.style.color='#e07040'; msg.textContent=error.message || 'Не вдалося змінити пароль'; msg.style.display='block';
  }
}

/* ═══════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════ */
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

function sanitizeHTMLFragment(fragment) {
  const blockedTags = new Set(['script', 'iframe', 'object', 'embed', 'link', 'meta']);
  fragment.querySelectorAll('*').forEach(node => {
    if (blockedTags.has(node.tagName.toLowerCase())) {
      node.remove();
      return;
    }
    Array.from(node.attributes).forEach(attr => {
      const name = attr.name.toLowerCase();
      const normalizedValue = String(attr.value || '').replace(/[\u0000-\u001f\s]+/g, '').toLowerCase();
      const allowedAppHandler = ['onclick', 'onkeydown', 'onsubmit', 'onchange', 'oninput'].includes(name)
        && !/(?:javascript:|alert\s*\(|<\s*script|onerror\s*=)/i.test(attr.value || '');
      if (name.startsWith('on') && !allowedAppHandler) {
        node.removeAttribute(attr.name);
        return;
      }
      if ((name === 'href' || name === 'src' || name === 'xlink:href' || name === 'formaction') && normalizedValue.startsWith('javascript:')) {
        node.removeAttribute(attr.name);
      }
    });
  });
}

function safeHTMLFragment(html) {
  const template = document.createElement('template');
  /* eslint-disable-next-line no-unsanitized/property */
  template.innerHTML = String(html ?? '');
  sanitizeHTMLFragment(template.content);
  return template.content;
}

function safeSetHTML(target, html) {
  if (!target) return;
  target.replaceChildren(safeHTMLFragment(html));
}

function safeAppendHTML(target, html) {
  if (!target) return;
  target.appendChild(safeHTMLFragment(html));
}
function toast(msg) { const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3400); }
function stLbl(s) { return {pending:'Нова',new:'Нова',confirmed:'Схвалено',changes_pending:'Зміни на розгляді'}[s]||'Нова'; }
function fmtD(d) { if(!d) return '—'; try { return new Date(d).toLocaleDateString('uk-UA',{day:'2-digit',month:'2-digit',year:'numeric'}); } catch { return d; } }


/* ═══════════════════════════════════════════════════════
   INIT — runs on page load
═══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  if (document.body.dataset.page === 'admin') return;
  buildEmbers();
  initReveal();
  renderPublicMenu('all');
  renderPublicReviews();
  updatePublicAuthUI();
  const bd = document.getElementById('b-d');
  if (bd) bd.min = new Date().toISOString().split('T')[0];
  fixLayout(); window.addEventListener('resize', fixLayout);
});
