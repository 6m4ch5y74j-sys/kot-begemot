// Rule-based lexicons (no AI). Phrase lists are drawn from standard Russian/English
// cliché collections and literary-device references (Wikipedia: «Клише», «Парцелляция (синтаксис)»,
// «Звукопись», «Персонификация»; examples from Balmont, Blok, Pasternak, Grishkovets).
window.BegemotLexicons = {
  ru: {
    stopwords: `и в во не что он на я с со как а то все всё этот эта эти тот та те мы вы они оно
    но да ли же бы по из от до для при над под о об обо у к ко за между через после перед без
    был была были было быть есть будет если потому поэтому однако зато лишь только уже ещё
    очень так тут там здесь теперь тогда потом вдруг однажды вместе потом куда откуда когда
    зачем почему кто кому кого кем чем чьи чей её его их наш ваш мой твой своя
    свой свои самом самом сам себя себе этот эта эта может можно нужно надо
   сказать сказал сказала говорил говорила словно будто точно как будто будто бы
    два три четыре пять один одна одно первая первый включает включает затем наконец временем
    между тем впрочем значит значит так что чтобы дабы если бы либо или ни ни же`.split(/\s+/).filter(w=>/^[а-яё]+$/i.test(w)),
    cliches: [
      'как известно','не секрет, что','на сегодняшний день','в настоящее время','в свете последних событий',
      'нельзя не отметить','нельзя не согласиться','следует отметить','стоит отметить','играет важную роль',
      'играет огромную роль','имеет огромное значение','имеет место быть','с уверенностью можно сказать',
      'без всякого сомнения','вряд ли можно сомневаться','как правило','в общем и целом','подводя итог',
      'в заключение хочется отметить','в итоге можно сделать вывод','из вышесказанного следует',
      'к сожалению, следует констатировать','на первый взгляд','не за горами','на краю пропасти',
      'точка невозврата','переломный момент','исторический момент','в вихре событий','на пороге перемен',
      'ветер перемен','новый виток истории','деньги не падают с неба','как гром среди ясного неба',
      'как снег на голову','как дважды два','не всё то золото, что блестит','клин клином вышибают',
      'тише едешь — дальше будешь','волк в овечьей шкуре','капля в море','последний из могикан',
      'авгиевы конюшни','прокрустово ложе','ничего не предвещало беды','с головы до ног',
      'от мала до велика','время летит','время не ждёт','на долгие годы','в самом расцвете сил',
      'неизгладимое впечатление','оставило след в душе','наполнило сердце','пролить свет на',
      'открыть новую страницу','поставить точку','между строк','принять во внимание','взять за основу',
      'придерживаться мнения','всё имеет своё объяснение','у каждого есть своя правда',
      'смело можно утверждать','не преувеличивая','отдавая должное','в силу того что',
      'в связи с тем что','и так далее','и тому подобное','и прочее',
      'в итоге','конечно же','разумеется','само собой разумеется','без лишних слов'
    ].filter(x=>/^[а-яё ,—\-]+$/i.test(x)),
    simileMarkers: ['как будто','словно бы','словно','будто','точно','подобно','напоминает','похож на','похожа на','как'],
    metaphorFrames: [
      'море (?:света|огня|людей|мыслей|кров[ия]|слёз|музыки|тишины|тумана)',
      'волн[аы] (?:страха|тепла|паники|воспоминаний|света|звука)',
      'вихр[ьи] (?:событий|страстей|мыслей|пыли|ветра)',
      'тьма (?:накрыла|поглотила|обняла|сошла)',
      'мрак (?:поглотил|накрыл|сгустился)',
      'тишина (?:повисла|нависла|обняла|воцарилась)',
      '(?:страх|ужас) (?:схватил|охватил|сковал|впился)',
      '(?:надежда|любовь|радость) (?:вспыхнула|воскресла|ударила|расцвела)',
      'память (?:ожила|воскресла|вернулась|вспыхнула)',
      'время (?:утекло|бежит|летит|остановилось|повисло)',
      '(?:боль|тоска|грусть) (?:отпустила|подточила|сгрызла|изнула)',
      'свет (?:прорезал|разлился|пролился| проник)',
      'эхо (?:разнеслось|отозвалось|замерло)',
      'шепот (?:ветра|времени|ночи|города)',
      'золото (?:волос|осени|света|времени)',
      '(?:стальные|каменные|железные) (?:нервы|руки|лицо|взгляд|пальцы)',
      '(?:алмаз|бриллиант) (?:слёз|чистоты)',
      'нить (?:времени|судьбы|памяти|разговора|жизни)',
      'гонка за временем','баланс на грани','груз прошлого','шрам на душе',
      'лабиринт (?:памяти|мыслей|коридоров)','паутина (?:лжи|времени|памяти)',
      'мост между (?:прошлым|нами|мирами)','якорь в (?:прошлом|будущем)'
    ].filter(x=>!/[^\p{L}\p{N}\s()\[\]|:.,—\-]/u.test(x)),
    inanimate: `ветер дождь снег солнце луна месяц ночь утро день заря тьма тишина море река вода огонь пламя
      дерево ветка лист цветок роза дом стена окно дверь книга бумага письмо время судьба память город
      улица фонарь туча облако звезда камень железо часы примус самовар тень туман гроза молния эхо
      переулок осень зима весна лето дорога тропинка сад парк мост колокол свеча скамейка штора`.split(/\s+/),
    animateVerbs: `шептал|шептала|шептали|говорил|говорила|говорили|улыбался|улыбалась|улыбались|смеялся|смеялась|смеялись
      плакал|плакала|плакали|пел|пела|пели|дышал|дышала|дышали|спал|спала|спали|просыпался|просыпалась|просыпались
      бежал|бегала|бежали|догонял|догоняла|ласкал|ласкала|обнимал|обнимала|глядел|глядела|глядели
      смотрел|смотрела|смотрели|стучал|стучала|стучали|капал|капала|капали|шелестел|шелестела|шелестели
      шуршал|шуршала|шуршали|выл|выла|выли|стонал|стонала|стонали|вздыхал|вздыхала|вздыхали
      сердился|сердилась|радовался|радовалась|поманил|поманила|подкрался|подкралась|накрыл|накрыла
      поглотил|поглотила|попросил|попросила|ответил|ответила|напомнил|напомнила|звал|звала|махал|махала
      кивал|кивала|танцевал|танцевала|проснулся|проснулась|прокинулся|прокинулась|пожирал|пожирала
      целовал|целовала|облизывал|облизывала|тянулся|тянулась|потянулся|потянулась|зашептал|зашептала`.split('|').map(x => x.trim()),
    expressiveAdjs: `мрачный|сумрачный|печальный|грустный|торжественный|таинственный|загадочный|золотой|серебряный
      холодный|тёплый|жгучий|обжигающий|ледяной|тяжёлый|лёгкий|нежный|мягкий|шёлковый|бархатный|железный
      стальной|стеклянный|хрупкий|прочный|глухой|тихий|шумный|громкий|шёпотный|медленный|быстрый|суетливый
      ленивый|сонный|бодрствующий|смутный|неясный|туманный|ясный|светлый|тёмный|прозрачный|мутный
      странный|чудной|нелепый|смешной|страшный|жуткий|зловещий|добрый|злой|ласковый|суровый|жестокий
      бесконечный|вечный|короткий|длинный|глубокий|мелкий|высокий|низкий|огромный|маленький|крошечный
      одинокий|пустынный|забытый|живой|мёртвый|увядший|свежий|пыльный|старый|новый|пылающий|тлеющий
      тревожный|спокойный|робкий|смелый|дерзкий|гордый|смиренный|пьяный|трезвый|сытый|голодный
      изумрудный|багровый|алый|бледный|пепельный|янтарный|медовый|молочный|песчаный|пепельно-серый`.split('|').map(x => x.trim()),
    soundWords: `шуршат|шуршит|шорох|шепчет|шепчут|шепот|шипит|шипение|свистит|свист|скрипит|скрип
      стучит|стук|капает|каплет|жужжит|жужжание|гудит|гул|грохочет|грохот|трещит|треск|хрустит|хруст
      булькает|бульканье|бормочет|бормотание|шелестит|шелест|звенит|звон|дребезжит|дребезг|рычит|рык
      мяучит|мурлычет|мурлыканье|фыркает|фырканье|чирикает|чирик|каркает|карканье|воет|вой|стонет|стон
      вздыхает|вздох|дышит|дыхание|плещется|плеск|шлёпает|шлёпанье|щелкает|щёлк|хлоп|бац|бум|тах`.split('|').map(x => x.trim()),
    parcelStarters: `и|а|но|да|же|ли|бы|впрочем|однако|зато|именно|даже|почти|совсем|наверное|видимо
      вероятно|конечно|разумеется|к сожалению|к счастью|вдруг|внезапно|и тут|и вот|а тут|а вот|так|так и
      о|об|про|без|с|в|на|под|над|при|из|от|до|для|по|через|между|после|перед|к|ко|у|за|не|ни|уж|уже
      только|лишь|ещё|еще|опять|снова|всего|лишь бы|чуть|совсем не|никак не|разве что|причём|причем`.split(/\s+/),
    connectives: `поэтому|однако|затем|впрочем|вдруг|между тем|таким образом|к тому же|ибо|итак|следовательно
     притом|причём|вместе с тем|в то же время|напротив|более того|к счастью|к сожалению|в итоге
     наконец|сначала|потом|далее|зато|ведь|уж| стало быть|значит|тем не менее|несмотря на это
     в результате|ввиду этого|по этой причине|в своё время|в этот момент|в ту же секунду`.split(/\s+/).filter(Boolean),
    extraDictWords: `бегемот воланд маргарита мастер коровьев азазелло грибоедов массолит фикбук фанфик
      примус самовар берлиоз бездомный степа поплавский варенуха алоизий шеровиц пастернак булгаков
      балмонт блок чехов гришковец котик`.split(/\s+/).filter(w=>/^[а-яё-]+$/i.test(w))
  },
  en: {
    stopwords: `the a an and or but if then than that this these those there here it its is are was were be been
      being am i you he she we they them his her their our your my of to in on at for with by from as into
      over under about through during before after above below between out up down off again further once
      when where why how who whom which what whose not no nor so too very just also only even still yet
      already ever never always often sometimes usually maybe perhaps might could would should can will
      must shall may did do does done had has have having he'd she'd i'm we're it's don't didn't isn't
      wasn't aren't weren't won't can't couldn't wouldn't shouldn't one two three four five first next
      last while against among around toward towards upon within without despite although though because
      since unless until whether either neither both each every all any some many much more most less
      least other another such same own said says say told tell asked ask like well yes okay oh ah`.split(/\s+/),
    cliches: [
      'at the end of the day','it goes without saying','needless to say','in this day and age',
      'the fact of the matter is','to make a long story short','last but not least','when all is said and done',
      'best of both worlds','a blessing in disguise','a dime a dozen','a shot in the dark',
      'better late than never','born and raised','calm before the storm','crystal clear',
      'dead as a doornail','easier said than done','every cloud has a silver lining','few and far between',
      'for better or worse','in the nick of time','let the cat out of the bag','out of the blue',
      'no pain, no gain','bite the bullet','break the ice','get cold feet','the elephant in the room',
      'hit the nail on the head','ivory tower','low-hanging fruit','move the needle','on the same page',
      'paradigm shift','piece of cake','silent as the grave','spick and span','throw under the bus',
      'turning point','window of opportunity','bend over backwards','beat around the bush',
      'a fate worse than death','in the heat of the moment','speak volumes','the writing is on the wall',
      'water under the bridge','back to square one','a slippery slope','a double-edged sword',
      'play with fire','read between the lines','the tip of the iceberg','a walk in the park',
      'the lion\'s share','a wolf in sheep\'s clothing','against all odds','a race against time',
      'the last straw','a storm is brewing','nothing short of','at this point in time',
      'in the final analysis','from time immemorial','it is what it is','the rest is history',
      'a blessing and a curse','the calm before','in the blink of an eye','scared stiff',
      'cold as ice','plain as day','sound as a bell','fit as a fiddle','thick as thieves'
    ],
    simileMarkers: ['as if','as though','just like','similar to','reminds me of','looks like','sounds like','like a','like the','as ... as'],
    metaphorFrames: [
      'a (?:sea|wave|storm|flood|river|tide|torrent|wall|blanket|curtain|veil|shroud|web|forest|field|garden|swarm|cloud|mountain) of',
      '(?:the|a) (?:heart|eye|face|soul|hand|mouth|teeth|arm|back|bone) of (?:the|time|winter|night|the city|fate|memory|death)',
      '(?:time|silence|darkness|fear|hope|love|memory|sorrow|anger|joy|sleep|death|night|winter|shadow) (?:flew|raced|crept|stole|fell|settled|hung|sank|rose|gripped|seized|wrapped|swallowed|poured|drifted|crawled|faded|bloomed|ignited|froze|drowned)',
      'a (?:spark|glimmer|ray|beam|shadow|trace|thread|shred|fragment|echo|whisper|hint|glint|drop|grain) of',
      '(?:a|the) (?:labyrinth|maze|abyss|prison|cage|mirror|stage|crossroads|bridge|anchor|chain|tangle) of',
      'buried (?:in|under) (?:a|the) (?:mountain|pile|sea|wave|heap) of',
      'the (?:weight|burden|load|ghost|shadow|echo) of (?:the past|memory|guilt|fear|silence)',
      '(?:steel|iron|stone|glass|velvet|golden|silver|silken) (?:nerves|heart|face|gaze|voice|hands|walls|skin)'
    ],
    inanimate: `wind rain snow sun moon night morning dawn dusk darkness silence sea river water fire flame
      tree branch leaf flower house wall window door book paper letter time fate memory city street lamp
      cloud star stone clock shadow fog mist storm thunder wave autumn winter spring summer road path
      garden bridge bell candle curtain floor ceiling mirror ink pen table chair`.split(/\s+/),
    animateVerbs: `whispered|whispers|spoke|speaks|smiled|smiles|laughed|laughs|wept|weeps|cried|cries
      sang|sings|breathed|breathes|slept|sleeps|woke|wakes|awoke|ran|runs|chased|chases|caressed|caresses
      embraced|embraces|watched|watches|looked|looks|stared|stares|knocked|knocks|dripped|drips
      rustled|rustles|howled|howls|moaned|moans|sighed|sighs|groaned|groans|frowned|frowns|rejoiced
      crept|creeps|begged|begs|answered|answers|called|calls|beckoned|beckons|nodded|nods|danced|dances
      clutched|clutches|gripped|grips|stole|steals|wrapped|wraps|kissed|kisses|licked|licks|stretched|stretches
      murmured|murmurs|muttered|mutters|hissed|hisses|purred|purrs|snarled|snarls|shivered|shivers
      waited|waits|listened|listens|winked|winks|smirked|smirks|sneaked|sneaks`.split('|').map(x => x.trim()),
    expressiveAdjs: `gloomy|somber|melancholy|solemn|mysterious|enigmatic|golden|silver|silvery|cold|warm|burning|icy
      heavy|light|gentle|soft|silken|velvet|iron|steel|glassy|fragile|sturdy|deaf|quiet|noisy|loud|hushed
      slow|swift|restless|lazy|sleepy|wakeful|vague|dim|clear|bright|dark|transparent|murky|strange|odd|absurd
      comic|dreadful|eerie|sinister|kind|cruel|tender|stern|harsh|endless|eternal|brief|long|deep|shallow
      high|low|huge|tiny|lonely|desolate|forgotten|alive|dead|withered|fresh|dusty|ancient|new|blazing
      smoldering|anxious|calm|timid|bold|defiant|proud|humble|drunk|sober|emerald|crimson|scarlet|pale
      ashen|amber|honeyed|milky|sandy|fading|haunted|hollow|restless|ruthless|merciful|bitter|sweet`.split('|').map(x => x.trim()),
    soundWords: `whisper|whispers|whispered|rustle|rustles|rustled|hiss|hisses|hissed|whistle|whistles|whistled
      creak|creaks|creaked|clatter|clatters|clattered|drip|drips|dripped|buzz|buzzes|buzzed|hum|hums|hummed
      rumble|rumbles|rumbled|crackle|crackles|crackled|crunch|crunches|crunched|bubble|bubbles|bubbled
      murmur|murmurs|murmured|mutter|mutters|muttered|tinkle|tinkles|tinkled|growl|growls|growled
      meow|meows|meowed|purr|purrs|purred|snarl|snarls|snarled|howl|howls|howled|moan|moans|moaned
      sigh|sighs|sighed|splash|splashes|splashed|slap|slaps|click|clicks|clack|clacks|thud|thuds|bang|bangs`.split('|').map(x => x.trim()),
    parcelStarters: `and|but|so|yet|for|or|nor|still|even|almost|quite|very|perhaps|maybe|probably|certainly
      of|in|on|at|to|from|with|by|for|under|over|through|without|within|not|never|only|just|also|too
      suddenly|abruptly|then|now|here|there|after|before|behind|above|below|besides|however|though|because
      unless|until|while|when|where|as|if|once|again|still|no|all|one|two|the|a`.split(/\s+/),
    connectives: `therefore|however|moreover|meanwhile|consequently|furthermore|nevertheless|nonetheless|thus
      hence|yet|still|besides|then|afterwards|subsequently|finally|initially|firstly|secondly|in addition
      in contrast|on the contrary|as a result|for this reason|in spite of this|even so|and so|in short
      to sum up|on the other hand|at the same time|all at once|suddenly|later|earlier|before long`.split(/\s+/),
    extraDictWords: `begemot voland margarita korovyev azazello griboyedov ficbook fanfic primus
      bulgakov pasternak grishkovets balmont blok chekhov`.split(/\s+/)
  }
};
