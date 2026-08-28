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

const CAT_LABELS = {"mangal":"🔥 Мангал","vertel":"🐑 Вертел","ryba":"Риба","salaty":"Салати","zakusky":"Закуски","garnyry":"Гарніри","napoi":"Напої"};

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

/* ─── Get current menu (server edits override default) ─── */
function getMenu() { return LS.get('menu', DEFAULT_MENU); }


/* ═══════════════════════════════════════════════════════
   APP.JS — View switching, UI, menu, reviews, booking
═══════════════════════════════════════════════════════ */

/* ── VIEW SWITCHING ── */

// Switch back to public site
function switchToPublic() {
  const publicView = document.getElementById('public-view');
  if (publicView) publicView.style.display = 'block';
  document.getElementById('public-view').style.display = 'block';
  history.pushState({ view: 'public' }, '', '#');
}

// Handle browser back/forward
window.addEventListener('popstate', e => {
  const publicView = document.getElementById('public-view');
  if (publicView) publicView.style.display = 'block';
});

/* ── UPDATE PUBLIC NAV UI ── */
function updatePublicAuthUI() {
  const wr  = document.getElementById('wr-wrap');
  const rp  = document.getElementById('rl-prompt');

  if (wr)  wr.style.display = 'none';
  if (rp)  rp.style.display = 'block';
  document.getElementById('bk-banner').style.display = 'none';
  document.getElementById('bk-guest').style.display = 'none';
}

/* ── NAVBAR ── */
let mobNavCloseTimer = null;
function toggleMob() {
  const nav = document.getElementById('mob-nav');
  if (!nav) return;
  if (nav.classList.contains('open')) return closeMob();
  clearTimeout(mobNavCloseTimer);
  nav.style.display = 'block';
  requestAnimationFrame(() => nav.classList.add('open'));
}
function closeMob()  {
  const nav = document.getElementById('mob-nav');
  if (!nav) return;
  nav.classList.remove('open');
  clearTimeout(mobNavCloseTimer);
  mobNavCloseTimer = setTimeout(() => {
    if (!nav.classList.contains('open')) nav.style.display = 'none';
  }, 260);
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
  if (isMobileMenuFlow()) {
    openMobileMenuCategory(cat);
    return;
  }
  renderPublicMenu(cat);
}
function showFullMenu() {
  document.querySelectorAll('.mt').forEach(b => b.classList.remove('on'));
  renderPublicMenu('all');
}
function renderPublicMenu(cat) {
  const items = getMenu()[cat] || [];
  const g = document.getElementById('mgrid');
  safeSetHTML(g, items.map((it, index) => `
    <div class="mc menu-card-reveal">
      ${it.b ? `<div class="fbg">${it.b}</div>` : ''}
      <div class="mc-iw">${it.img ? `<img ${menuImageAttrs(it.img, it.n || '', index < 10)}/>` : ''}</div>
      <div class="mc-bd">
        <h3 class="mc-nm">${esc(it.n)}</h3>
        <p class="mc-dc">${esc(it.d)}</p>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="mc-wt">${esc(it.w)}</span>
          <span class="mc-pr">${it.p.toLocaleString()} грн</span>
        </div>
      </div>
    </div>`).join(''));
  initMenuImages(g);
  initReveal(g);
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
  updateReviewsDisclosure(all.length);
  initReveal();
}
function updateReviewsDisclosure(reviewCount) {
  const section = document.getElementById('reviews');
  const wrap = document.getElementById('reviews-more-wrap');
  const button = document.getElementById('reviews-toggle');
  if (!section || !wrap || !button) return;
  if (typeof window.rrMobileReviewsExpanded !== 'boolean') window.rrMobileReviewsExpanded = false;
  wrap.hidden = reviewCount <= 3;
  if (reviewCount <= 3) window.rrMobileReviewsExpanded = false;
  section.classList.toggle('reviews-expanded', window.rrMobileReviewsExpanded);
  button.setAttribute('aria-expanded', String(window.rrMobileReviewsExpanded));
  button.textContent = window.rrMobileReviewsExpanded ? 'Згорнути відгуки' : 'Переглянути більше';
}
function toggleMobileReviews() {
  window.rrMobileReviewsExpanded = !window.rrMobileReviewsExpanded;
  updateReviewsDisclosure(document.querySelectorAll('#rev-grid .rc').length);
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
let revealObserver = null;
function initReveal(scope = document) {
  const targets = scope.querySelectorAll?.('.rv:not(.in),.rl:not(.in),.rr:not(.in)') || [];
  if (!targets.length) return;
  if (!('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('in'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      });
    }, {threshold:.08, rootMargin:'0px 0px -30px 0px'});
  }
  targets.forEach(el => revealObserver.observe(el));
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
function stLbl(s) { return {pending:'Нова',new:'Нова',confirmed:'Схвалено'}[s]||'Нова'; }
function fmtD(d) { if(!d) return '—'; try { return new Date(d).toLocaleDateString('uk-UA',{day:'2-digit',month:'2-digit',year:'numeric'}); } catch { return d; } }

const MENU_IMAGE_WIDTH = 600;
const MENU_IMAGE_HEIGHT = 400;
const MENU_IMAGE_PRIORITY_COUNT = 0;
const MENU_IMAGE_SIZES = '(max-width: 640px) min(360px, calc(100vw - 32px)), (max-width: 1200px) 50vw, 600px';
const MENU_IMAGE_PLACEHOLDER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
const MENU_RENDER_BATCH_SIZE = 10;
const MENU_IMAGE_ROOT_MARGIN = '1000px 0px';
let menuImageObserver = null;
let menuRenderToken = 0;
let menuDataLoadScheduled = false;
let menuCache = null;
let menuLoadPromise = null;
let menuRenderedViewKey = '';
let menuRenderedSignature = '';
let mobileMenuMode = 'category';

function isQrMenuPage() {
  return document.body?.dataset?.page === 'qr-menu';
}

function rrApplyPublicCategoryLabels(labels) {
  if (!labels || typeof labels !== 'object') return;
  Object.keys(labels).forEach(category => {
    if (labels[category]) CAT_LABELS[category] = labels[category];
  });
}

function scheduleIdleTask(task, options = {}) {
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(task, options);
  }
  return window.setTimeout(() => task({ didTimeout: false, timeRemaining: () => 0 }), options.timeout || 32);
}

function isMobileMenuFlow() {
  return typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches;
}

function menuLocalImageBase(src) {
  const match = String(src || '').match(/^\/images\/menu\/(.+?)\.(?:jpe?g|webp)$/i);
  return match ? `/images/menu/${match[1].replace(/-(?:360|640)$/i, '')}` : '';
}

function menuPreferredImageSrc(src) {
  const base = menuLocalImageBase(src);
  return base ? `${base}-640.webp` : String(src || '');
}

function menuResponsiveSrcset(src) {
  const base = menuLocalImageBase(src);
  return base ? `${base}-360.webp 360w, ${base}-640.webp 640w` : '';
}

function menuImageAttrs(src, alt, index = 0) {
  const imageSrc = menuPreferredImageSrc(src);
  const srcset = menuResponsiveSrcset(imageSrc);
  void index;
  if (!imageSrc) return '';
  return `class="mc-img" src="${esc(imageSrc)}"${srcset ? ` srcset="${esc(srcset)}" sizes="${esc(MENU_IMAGE_SIZES)}"` : ''} alt="${esc(alt || '')}" width="600" height="400" decoding="async" loading="lazy" fetchpriority="low" onload="this.dataset.loaded='true';this.classList.add('is-loaded')" onerror="this.parentElement.style.background='rgba(212,175,55,.04)'"`;
}

function createMenuImage(slot) {
  if (!slot?.dataset?.menuImg || slot.querySelector('img[data-loaded="true"], img')) return null;
  const holder = document.createElement('div');
  safeSetHTML(holder, `<img ${menuImageAttrs(slot.dataset.menuImg, slot.dataset.menuAlt || '', Number(slot.dataset.menuIndex || 0))}/>`);
  return holder.firstElementChild;
}

function activateMenuImageSlot(slot) {
  if (slot.querySelector('img[data-loaded="true"], img')) {
    slot.removeAttribute('data-menu-observed');
    return;
  }
  const img = createMenuImage(slot);
  slot.removeAttribute('data-menu-observed');
  slot.removeAttribute('data-menu-img');
  slot.removeAttribute('data-menu-alt');
  slot.removeAttribute('data-menu-index');
  if (img) slot.appendChild(img);
}

function initMenuImages(scope = document) {
  const slots = Array.from(scope.querySelectorAll?.('.mc-iw[data-menu-img]:not([data-menu-observed])') || []);
  if (!slots.length) return;
  if (!('IntersectionObserver' in window)) {
    let index = 0;
    const loadNextSlots = () => {
      const end = Math.min(index + MENU_RENDER_BATCH_SIZE, slots.length);
      while (index < end) activateMenuImageSlot(slots[index++]);
      if (index < slots.length) scheduleIdleTask(loadNextSlots, { timeout: 120 });
    };
    scheduleIdleTask(loadNextSlots, { timeout: 120 });
    return;
  }
  if (!menuImageObserver) {
    menuImageObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        activateMenuImageSlot(entry.target);
        menuImageObserver.unobserve(entry.target);
      });
    }, {threshold:.01, rootMargin:'1000px 0px'});
  }
  slots.forEach(slot => {
    slot.setAttribute('data-menu-observed', '1');
    menuImageObserver.observe(slot);
  });
}


/* ═══════════════════════════════════════════════════════
   INIT — runs on page load
═══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  if (isQrMenuPage()) return;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!window.location.hash) window.scrollTo(0, 0);
  if (window.location.hash === '#') history.replaceState({ view: 'public' }, '', location.pathname + location.search);
  buildEmbers();
  initReveal();
  renderPublicReviews();
  updatePublicAuthUI();
  const bd = document.getElementById('b-d');
  if (bd) bd.min = new Date().toISOString().split('T')[0];
  fixLayout(); window.addEventListener('resize', fixLayout);
});
