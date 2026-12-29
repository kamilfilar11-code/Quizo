const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 8e6 });
app.use(express.static("public"));

const rooms = new Map();
const rounds = [
  { id: "quiz", title: "Wielki Quiz", description: "Pytania z różnych dziedzin wiedzy ogólnej.", duration: 30, count: 25 },
  { id: "draw", title: "Mistrz Rysowania", description: "Każdy rysuje na swoim telefonie. Prace pokażemy dopiero po rundzie.", duration: 75, count: 3 },
  { id: "escape", title: "Escape Room", description: "Rozwiąż zagadki i wydostań się z pokoju.", duration: 75, count: 15 },
  { id: "map", title: "Polska na mapie", description: "Rozpoznaj prawdziwe miejscowości Polski.", duration: 35, count: 8 },
  { id: "music", title: "Muzyczne Wyzwanie", description: "Pytania o wykonawców, utwory, instrumenty i historię muzyki.", duration: 25, count: 25 },
  { id: "final", title: "Wielki Finał", description: "Osobna pula pytań finałowych — podwójne punkty!", duration: 30, count: 10 }
];

// Ręcznie przygotowane pytania — bez generatora przestawiającego te same hasła.
const quiz = [
{q:"Która pustynia jest największą gorącą pustynią świata?",a:["Gobi", "Sahara", "Kalahari", "Atakama"],correct:1},
{q:"W którym roku rozpoczęła się II wojna światowa?",a:["1918", "1939", "1941", "1945"],correct:1},
{q:"Który pierwiastek ma symbol chemiczny Fe?",a:["Fluor", "Fosfor", "Żelazo", "Miedź"],correct:2},
{q:"Która planeta jest największa w Układzie Słonecznym?",a:["Saturn", "Jowisz", "Neptun", "Ziemia"],correct:1},
{q:"Jak nazywa się stolica Kanady?",a:["Toronto", "Vancouver", "Ottawa", "Montreal"],correct:2},
{q:"Kto napisał powieść „Lalka”?",a:["Bolesław Prus", "Henryk Sienkiewicz", "Eliza Orzeszkowa", "Stefan Żeromski"],correct:0},
{q:"Który ocean jest największy?",a:["Atlantycki", "Indyjski", "Arktyczny", "Spokojny"],correct:3},
{q:"W jakim państwie znajduje się Machu Picchu?",a:["Meksyk", "Peru", "Chile", "Boliwia"],correct:1},
{q:"Który narząd produkuje insulinę?",a:["Wątroba", "Trzustka", "Nerki", "Śledziona"],correct:1},
{q:"Ile boków ma sześciokąt?",a:["5", "6", "7", "8"],correct:1},
{q:"Kto namalował „Gwiaździstą noc”?",a:["Claude Monet", "Vincent van Gogh", "Pablo Picasso", "Salvador Dalí"],correct:1},
{q:"Jak nazywa się najdłuższa rzeka Polski?",a:["Odra", "Bug", "Wisła", "Warta"],correct:2},
{q:"Który gaz stanowi największą część ziemskiej atmosfery?",a:["Tlen", "Azot", "Dwutlenek węgla", "Argon"],correct:1},
{q:"W którym mieście znajduje się Koloseum?",a:["Ateny", "Rzym", "Florencja", "Neapol"],correct:1},
{q:"Który ssak składa jaja?",a:["Koala", "Dziobak", "Nietoperz", "Delfin"],correct:1},
{q:"Jak nazywa się proces, w którym rośliny wytwarzają związki organiczne z użyciem światła?",a:["Fermentacja", "Fotosynteza", "Oddychanie", "Transpiracja"],correct:1},
{q:"Który kraj ma kształt przypominający but?",a:["Grecja", "Włochy", "Portugalia", "Chorwacja"],correct:1},
{q:"Kto był pierwszym człowiekiem na Księżycu?",a:["Jurij Gagarin", "Neil Armstrong", "Buzz Aldrin", "Michael Collins"],correct:1},
{q:"Jaka jest waluta Japonii?",a:["Won", "Juan", "Jen", "Baht"],correct:2},
{q:"W którym roku Polska przystąpiła do Unii Europejskiej?",a:["1999", "2001", "2004", "2007"],correct:2},
{q:"Który metal jest ciekły w temperaturze pokojowej?",a:["Rtęć", "Aluminium", "Cynk", "Nikiel"],correct:0},
{q:"Jak nazywa się najwyższy szczyt Afryki?",a:["Kenia", "Kilimandżaro", "Atlas", "Ruwenzori"],correct:1},
{q:"Kto stworzył postać Sherlocka Holmesa?",a:["Agatha Christie", "Arthur Conan Doyle", "Charles Dickens", "J.R.R. Tolkien"],correct:1},
{q:"Ile wynosi suma kątów wewnętrznych trójkąta w geometrii euklidesowej?",a:["90°", "180°", "270°", "360°"],correct:1},
{q:"Który instrument mierzy ciśnienie atmosferyczne?",a:["Termometr", "Barometr", "Higrometr", "Anemometr"],correct:1},
{q:"W jakim mieście znajduje się siedziba Parlamentu Europejskiego, w którym odbywają się sesje plenarne?",a:["Bruksela", "Strasburg", "Luksemburg", "Haga"],correct:1},
{q:"Który kontynent jest najmniejszy pod względem powierzchni?",a:["Europa", "Antarktyda", "Australia", "Ameryka Południowa"],correct:2},
{q:"Jak nazywa się nauka o grzybach?",a:["Botanika", "Mykologia", "Entomologia", "Ornitologia"],correct:1},
{q:"Kto skomponował operę „Czarodziejski flet”?",a:["Giuseppe Verdi", "Wolfgang Amadeus Mozart", "Richard Wagner", "Gioachino Rossini"],correct:1},
{q:"Które miasto leży nad Sekwaną?",a:["Madryt", "Paryż", "Berlin", "Praga"],correct:1},
{q:"Jaka jest jednostka natężenia prądu w układzie SI?",a:["Wolt", "Wat", "Amper", "Om"],correct:2},
{q:"Który polski astronom sformułował teorię heliocentryczną?",a:["Jan Heweliusz", "Mikołaj Kopernik", "Aleksander Wolszczan", "Marcin Bylica"],correct:1},
{q:"W którym państwie leży Petra, starożytne miasto wykute w skale?",a:["Jordania", "Egipt", "Turcja", "Iran"],correct:0},
{q:"Jak nazywa się największa wyspa świata, nieuznawana za kontynent?",a:["Madagaskar", "Borneo", "Grenlandia", "Nowa Gwinea"],correct:2},
{q:"Która witamina jest wytwarzana w skórze pod wpływem promieniowania UVB?",a:["Witamina A", "Witamina B12", "Witamina C", "Witamina D"],correct:3},
{q:"Kto napisał „Małego Księcia”?",a:["Jules Verne", "Antoine de Saint-Exupéry", "Victor Hugo", "Albert Camus"],correct:1},
{q:"Który z tych języków należy do grupy romańskiej?",a:["Węgierski", "Fiński", "Rumuński", "Polski"],correct:2},
{q:"Jak nazywa się zjawisko ugięcia światła na granicy ośrodków?",a:["Dyfrakcja", "Załamanie", "Polaryzacja", "Interferencja"],correct:1},
{q:"W którym mieście znajduje się słynna opera La Scala?",a:["Wenecja", "Mediolan", "Turyn", "Genua"],correct:1},
{q:"Który kraj wygrał pierwsze mistrzostwa świata w piłce nożnej w 1930 roku?",a:["Brazylia", "Włochy", "Urugwaj", "Argentyna"],correct:2},
{q:"Który gaz szlachetny jest używany w wielu neonowych reklamach?",a:["Hel", "Neon", "Argon", "Krypton"],correct:1},
{q:"Jaka jest stolica Australii?",a:["Sydney", "Melbourne", "Canberra", "Perth"],correct:2},
{q:"Która planeta obraca się wokół osi najszybciej?",a:["Mars", "Jowisz", "Wenus", "Merkury"],correct:1},
{q:"Jak nazywa się najgłębsze znane miejsce oceanów?",a:["Rów Tonga", "Rów Mariański", "Rów Sundajski", "Rów Puerto Rico"],correct:1},
{q:"Który narząd człowieka odpowiada głównie za filtrowanie krwi i produkcję moczu?",a:["Wątroba", "Płuca", "Nerki", "Trzustka"],correct:2},
{q:"W którym kraju znajduje się Angkor Wat?",a:["Tajlandia", "Kambodża", "Laos", "Wietnam"],correct:1},
{q:"Jaki jest chemiczny symbol srebra?",a:["Si", "Ag", "Au", "Sr"],correct:1},
{q:"Który malarz stworzył cykl obrazów „Nenufary”?",a:["Claude Monet", "Edgar Degas", "Paul Cézanne", "Édouard Manet"],correct:0},
{q:"Jak nazywa się największy księżyc Saturna?",a:["Europa", "Tytan", "Io", "Tryton"],correct:1},
{q:"Który język jest urzędowym językiem Brazylii?",a:["Hiszpański", "Portugalski", "Francuski", "Włoski"],correct:1},
{q:"W którym mieście znajduje się akropol ze słynnym Partenonem?",a:["Rzym", "Ateny", "Saloniki", "Sofia"],correct:1},
{q:"Ile wynosi pierwiastek kwadratowy z 144?",a:["10", "11", "12", "14"],correct:2},
{q:"Który polski król przeniósł stolicę z Krakowa do Warszawy?",a:["Bolesław Chrobry", "Zygmunt III Waza", "Jan III Sobieski", "Kazimierz Wielki"],correct:1},
{q:"Jak nazywa się nauka o trzęsieniach ziemi?",a:["Sejsmologia", "Meteorologia", "Klimatologia", "Wulkanologia"],correct:0},
{q:"Który ptak jest symbolem pokoju?",a:["Orzeł", "Gołąb", "Łabędź", "Żuraw"],correct:1},
{q:"Który kraj ma stolicę w Reykjavíku?",a:["Norwegia", "Islandia", "Finlandia", "Dania"],correct:1},
{q:"Jak nazywa się największy organ ludzkiego ciała?",a:["Wątroba", "Skóra", "Płuca", "Jelito cienkie"],correct:1},
{q:"Który metal ma symbol Cu?",a:["Cyna", "Cynk", "Miedź", "Chrom"],correct:2},
{q:"W jakim paśmie górskim leży Mont Blanc?",a:["Pireneje", "Alpy", "Karpaty", "Apeniny"],correct:1},
{q:"Który ocean leży między Afryką a Australią?",a:["Atlantycki", "Spokojny", "Indyjski", "Arktyczny"],correct:2},
{q:"Kto napisał „Quo vadis”?",a:["Bolesław Prus", "Henryk Sienkiewicz", "Władysław Reymont", "Stefan Żeromski"],correct:1},
{q:"Jak nazywa się stolica Nowej Zelandii?",a:["Auckland", "Christchurch", "Wellington", "Hamilton"],correct:2},
{q:"Który pierwiastek jest podstawowym składnikiem diamentów?",a:["Krzem", "Węgiel", "Wapń", "Siarka"],correct:1},
{q:"W którym roku odbyła się pierwsza nowożytna olimpiada?",a:["1888", "1896", "1900", "1912"],correct:1},
{q:"Która rzeka przepływa przez Budapeszt?",a:["Ren", "Dunaj", "Łaba", "Sekwana"],correct:1},
{q:"Jak nazywa się proces przejścia cieczy w gaz?",a:["Kondensacja", "Parowanie", "Krzepnięcie", "Sublimacja"],correct:1},
{q:"Który kraj słynie z regionu Transylwania?",a:["Bułgaria", "Rumunia", "Serbia", "Węgry"],correct:1},
{q:"Jaka jest jednostka częstotliwości w układzie SI?",a:["Dżul", "Herc", "Niuton", "Paskal"],correct:1},
{q:"Kto stworzył rzeźbę „Myśliciel”?",a:["Auguste Rodin", "Donatello", "Gian Lorenzo Bernini", "Henry Moore"],correct:0},
{q:"Który kontynent przecina równik i południk zerowy?",a:["Azja", "Afryka", "Ameryka Południowa", "Australia"],correct:1},
{q:"Jak nazywa się stolica Szwajcarii?",a:["Zurych", "Genewa", "Berno", "Bazylea"],correct:2},
{q:"Który narząd wytwarza żółć?",a:["Trzustka", "Wątroba", "Żołądek", "Śledziona"],correct:1},
{q:"Który zamek jest siedzibą brytyjskiego monarchy podczas pobytu w Londynie?",a:["Windsor", "Buckingham Palace", "Tower of London", "Hampton Court"],correct:1},
{q:"Jak nazywa się nauka o owadach?",a:["Ornitologia", "Entomologia", "Herpetologia", "Ichtiologia"],correct:1},
{q:"Który kraj jest największy pod względem powierzchni?",a:["Kanada", "Chiny", "Rosja", "USA"],correct:2},
{q:"Jaki jest symbol chemiczny potasu?",a:["P", "Pt", "Po", "K"],correct:3},
{q:"Która planeta ma najbardziej rozpoznawalny system pierścieni?",a:["Mars", "Saturn", "Wenus", "Merkury"],correct:1},
{q:"Jak nazywa się stolica Egiptu?",a:["Aleksandria", "Kair", "Giza", "Luksor"],correct:1},
{q:"Kto napisał dramat „Hamlet”?",a:["Christopher Marlowe", "William Shakespeare", "Molière", "Goethe"],correct:1},
{q:"Która część rośliny pobiera wodę z gleby?",a:["Liść", "Kwiat", "Korzeń", "Owoc"],correct:2},
{q:"Jak nazywa się największy półwysep Europy?",a:["Iberyjski", "Skandynawski", "Bałkański", "Apeniński"],correct:1},
{q:"Który kraj jest ojczyzną sushi?",a:["Chiny", "Japonia", "Korea Południowa", "Tajlandia"],correct:1},
{q:"Ile wynosi liczba rzymska XL?",a:["30", "40", "50", "60"],correct:1},
{q:"Który polski park narodowy słynie z ruchomych wydm?",a:["Białowieski", "Słowiński", "Tatrzański", "Kampinoski"],correct:1},
{q:"Jak nazywa się najbliższa Ziemi gwiazda po Słońcu?",a:["Syriusz", "Proxima Centauri", "Wega", "Betelgeza"],correct:1},
{q:"Który instrument służy do mierzenia temperatury?",a:["Barometr", "Termometr", "Manometr", "Wiatromierz"],correct:1},
{q:"W którym państwie leży miasto Marrakesz?",a:["Tunezja", "Maroko", "Algieria", "Egipt"],correct:1},
{q:"Jak nazywa się stolica Norwegii?",a:["Bergen", "Oslo", "Trondheim", "Stavanger"],correct:1},
{q:"Która część mózgu odpowiada przede wszystkim za równowagę i koordynację ruchów?",a:["Płat czołowy", "Móżdżek", "Rdzeń przedłużony", "Hipokamp"],correct:1},
{q:"Kto był autorem teorii względności?",a:["Niels Bohr", "Albert Einstein", "Max Planck", "Erwin Schrödinger"],correct:1},
{q:"Który kraj ma flagę z czerwonym kołem na białym tle?",a:["Bangladesz", "Japonia", "Singapur", "Indonezja"],correct:1},
{q:"Jak nazywa się największa gorąca pustynia Azji?",a:["Sahara", "Rub al-Chali", "Gobi", "Atakama"],correct:1},
{q:"Który polski poeta napisał „Pana Tadeusza”?",a:["Juliusz Słowacki", "Adam Mickiewicz", "Cyprian Kamil Norwid", "Zygmunt Krasiński"],correct:1},
{q:"W jakiej jednostce mierzy się moc?",a:["Amper", "Wat", "Om", "Wolt"],correct:1},
{q:"Który kraj jest znany z fiordów Geiranger i Nærøy?",a:["Szwecja", "Norwegia", "Islandia", "Dania"],correct:1},
{q:"Jak nazywa się stolica Meksyku?",a:["Monterrey", "Guadalajara", "Meksyk", "Puebla"],correct:2},
{q:"Który gaz rośliny pobierają z atmosfery podczas fotosyntezy?",a:["Tlen", "Azot", "Dwutlenek węgla", "Wodór"],correct:2},
{q:"Który z tych instrumentów jest instrumentem perkusyjnym?",a:["Fagot", "Kotły", "Obój", "Altówka"],correct:1},
{q:"Jak nazywa się największe jezioro Afryki?",a:["Tanganika", "Wiktorii", "Malawi", "Czad"],correct:1},
{q:"W którym mieście znajduje się most Karola?",a:["Bratysława", "Praga", "Wiedeń", "Budapeszt"],correct:1}
];
const musicQuestions = [
{q:"Kto skomponował „Boléro”?",a:["Claude Debussy", "Maurice Ravel", "Erik Satie", "Camille Saint-Saëns"],correct:1},
{q:"Który zespół nagrał album „Abbey Road”?",a:["The Rolling Stones", "The Beatles", "The Who", "Pink Floyd"],correct:1},
{q:"Kto był wokalistą zespołu Queen?",a:["David Bowie", "Freddie Mercury", "Mick Jagger", "Robert Plant"],correct:1},
{q:"Z jakiego kraju pochodzi zespół ABBA?",a:["Norwegia", "Dania", "Szwecja", "Finlandia"],correct:2},
{q:"Kto skomponował „Cztery pory roku”?",a:["Antonio Vivaldi", "Johann Sebastian Bach", "Georg Friedrich Händel", "Joseph Haydn"],correct:0},
{q:"Który instrument ma zwykle 88 klawiszy?",a:["Akordeon", "Fortepian", "Klawesyn", "Organy Hammonda"],correct:1},
{q:"Jak nazywa się wokalistka znana z albumu „21”?",a:["Adele", "Amy Winehouse", "Dua Lipa", "Sia"],correct:0},
{q:"Który zespół wydał utwór „Bohemian Rhapsody”?",a:["The Beatles", "Queen", "Led Zeppelin", "The Kinks"],correct:1},
{q:"Kto jest autorem opery „Halka”?",a:["Karol Szymanowski", "Stanisław Moniuszko", "Witold Lutosławski", "Henryk Wieniawski"],correct:1},
{q:"Z jakiego miasta wywodzi się zespół The Beatles?",a:["Londyn", "Manchester", "Liverpool", "Birmingham"],correct:2},
{q:"Który kompozytor napisał IX Symfonię z „Odą do radości”?",a:["Mozart", "Beethoven", "Schubert", "Brahms"],correct:1},
{q:"Jak nazywa się niski instrument smyczkowy większy od altówki?",a:["Skrzypce", "Wiolonczela", "Mandolina", "Kontrabas"],correct:1},
{q:"Kto nagrał album „Thriller”?",a:["Prince", "Michael Jackson", "Stevie Wonder", "Lionel Richie"],correct:1},
{q:"Który gatunek muzyczny narodził się na Jamajce?",a:["Flamenco", "Reggae", "Tango", "Fado"],correct:1},
{q:"Co oznacza określenie „a cappella”?",a:["Śpiew z orkiestrą", "Śpiew bez akompaniamentu instrumentalnego", "Śpiew bardzo cichy", "Śpiew w duecie"],correct:1},
{q:"Która polska artystka nagrała album „Granda”?",a:["Edyta Górniak", "Brodka", "Kasia Nosowska", "Daria Zawiałow"],correct:1},
{q:"Kto skomponował balet „Jezioro łabędzie”?",a:["Igor Strawiński", "Piotr Czajkowski", "Siergiej Prokofiew", "Siergiej Rachmaninow"],correct:1},
{q:"Który instrument należy do dętych blaszanych?",a:["Obój", "Klarnet", "Trąbka", "Flet"],correct:2},
{q:"Jaki pseudonim sceniczny nosiła Stefani Germanotta?",a:["P!nk", "Lady Gaga", "Lorde", "Madonna"],correct:1},
{q:"Który zespół wydał album „The Dark Side of the Moon”?",a:["Genesis", "Pink Floyd", "Deep Purple", "The Doors"],correct:1},
{q:"Kto jest autorem piosenki „Imagine”?",a:["Paul McCartney", "John Lennon", "George Harrison", "Elton John"],correct:1},
{q:"W jakim stylu muzycznym szczególnie ważna jest improwizacja?",a:["Marsz", "Jazz", "Polonez", "Chorał gregoriański"],correct:1},
{q:"Który kompozytor stworzył operę „Carmen”?",a:["Georges Bizet", "Giuseppe Verdi", "Giacomo Puccini", "Gaetano Donizetti"],correct:0},
{q:"Jak nazywa się urządzenie utrzymujące stałe tempo podczas ćwiczeń muzycznych?",a:["Tuner", "Metronom", "Mikser", "Equalizer"],correct:1},
{q:"Która z tych osób jest znana jako wirtuoz skrzypiec i kompozytor epoki romantyzmu?",a:["Niccolò Paganini", "Franz Liszt", "Frédéric Chopin", "Claude Debussy"],correct:0},
{q:"Z jakiego kraju pochodzi fado?",a:["Hiszpania", "Portugalia", "Włochy", "Grecja"],correct:1},
{q:"Kto był liderem zespołu Nirvana?",a:["Eddie Vedder", "Kurt Cobain", "Thom Yorke", "Chris Cornell"],correct:1},
{q:"Który instrument jest typowy dla muzyki flamenco?",a:["Koto", "Gitara", "Bałałajka", "Didgeridoo"],correct:1},
{q:"Jak nazywa się zapis wszystkich partii instrumentalnych utworu orkiestrowego?",a:["Libretto", "Partytura", "Aranżacja", "Etiuda"],correct:1},
{q:"Który zespół nagrał piosenkę „Smells Like Teen Spirit”?",a:["Pearl Jam", "Nirvana", "Soundgarden", "Alice in Chains"],correct:1},
{q:"Kto skomponował „Taniec z szablami”?",a:["Aram Chaczaturian", "Dmitrij Szostakowicz", "Modest Musorgski", "Nikołaj Rimski-Korsakow"],correct:0},
{q:"Która artystka wydała album „Back to Black”?",a:["Duffy", "Amy Winehouse", "Adele", "Lily Allen"],correct:1},
{q:"Jak nazywa się technika śpiewu polegająca na szybkim, rytmicznym wypowiadaniu tekstu?",a:["Jodłowanie", "Rap", "Bel canto", "Scat"],correct:1},
{q:"Który polski kompozytor stworzył „Etiudę rewolucyjną”?",a:["Stanisław Moniuszko", "Fryderyk Chopin", "Karol Szymanowski", "Ignacy Jan Paderewski"],correct:1},
{q:"W jakim mieście odbywa się słynny festiwal Sanremo?",a:["Neapol", "Sanremo", "Rzym", "Bolonia"],correct:1},
{q:"Kto skomponował „Eine kleine Nachtmusik”?",a:["Mozart", "Bach", "Haydn", "Handel"],correct:0},
{q:"Która z tych grup jest kojarzona z albumem „Rumours”?",a:["Fleetwood Mac", "Eagles", "The Police", "ABBA"],correct:0},
{q:"Jak nazywa się element instrumentu dętego, który drga i wzbudza dźwięk w klarnecie?",a:["Ustnik stroikowy", "Smyczek", "Menzura", "Tłumik"],correct:0},
{q:"Który artysta wydał album „Purple Rain”?",a:["David Bowie", "Prince", "Elvis Presley", "Bruce Springsteen"],correct:1},
{q:"Co w muzyce oznacza „crescendo”?",a:["Stopniowo coraz ciszej", "Stopniowo coraz głośniej", "Bardzo szybko", "Zwolnienie tempa"],correct:1},
{q:"Kto skomponował suitę orkiestrową „Planety”?",a:["Gustav Holst","Edward Elgar","Ralph Vaughan Williams","Benjamin Britten"],correct:0},
{q:"Jak nazywa się najwyższy typ głosu żeńskiego?",a:["Alt", "Mezzosopran", "Sopran", "Kontralt"],correct:2},
{q:"Który polski kompozytor napisał „Etiudę rewolucyjną”?",a:["Stanisław Moniuszko", "Fryderyk Chopin", "Karol Szymanowski", "Ignacy Jan Paderewski"],correct:1},
{q:"Który instrument ma stroiki i należy do dętych drewnianych?",a:["Trąbka", "Klarnet", "Puzon", "Waltornia"],correct:1},
{q:"Kto był wokalistą zespołu The Police?",a:["Sting", "Bono", "Phil Collins", "Morrissey"],correct:0},
{q:"Która artystka wydała album „Lemonade”?",a:["Rihanna", "Beyoncé", "Alicia Keys", "Mary J. Blige"],correct:1},
{q:"Z jakiego kraju pochodzi kompozytor Edvard Grieg?",a:["Szwecja", "Norwegia", "Dania", "Finlandia"],correct:1},
{q:"Jak nazywa się znak podwyższający dźwięk o pół tonu?",a:["Bemol", "Krzyżyk", "Kasownik", "Fermata"],correct:1},
{q:"Który zespół nagrał „Hotel California”?",a:["The Eagles", "Dire Straits", "The Doors", "Toto"],correct:0},
{q:"Kto skomponował operę „Tosca”?",a:["Giacomo Puccini", "Giuseppe Verdi", "Gioachino Rossini", "Gaetano Donizetti"],correct:0},
{q:"Który instrument ma strojenie E-A-D-G-B-E w standardowym wariancie?",a:["Gitara sześciostrunowa", "Mandolina", "Ukulele", "Wiolonczela"],correct:0},
{q:"Jaki gatunek muzyczny kojarzy się z Nowym Orleanem i Louisem Armstrongiem?",a:["Disco", "Jazz", "Punk", "Techno"],correct:1},
{q:"Kto wydał album „Purple Rain”?",a:["Prince", "David Bowie", "Lenny Kravitz", "George Michael"],correct:0},
{q:"Który kompozytor napisał „Boléro”?",a:["Maurice Ravel", "Claude Debussy", "Gabriel Fauré", "Erik Satie"],correct:0},
{q:"Jak nazywa się wspólny śpiew kilku osób na różne głosy?",a:["Monodia", "Chór", "Recitativo", "Solo"],correct:1},
{q:"Który zespół stworzył utwór „Losing My Religion”?",a:["R.E.M.", "U2", "Radiohead", "Oasis"],correct:0},
{q:"Kto był liderem zespołu The Doors?",a:["Jim Morrison", "Iggy Pop", "Lou Reed", "David Byrne"],correct:0},
{q:"Która polska wokalistka nagrała utwór „Szare miraże” z zespołem Maanam?",a:["Kora", "Edyta Bartosiewicz", "Urszula", "Kayah"],correct:0},
{q:"Który instrument jest typowy dla muzyki celtyckiej?",a:["Dudy", "Sitar", "Koto", "Balafon"],correct:0},
{q:"Kto skomponował „Peer Gynt”?",a:["Edvard Grieg", "Jean Sibelius", "Antonín Dvořák", "Bedřich Smetana"],correct:0},
{q:"Jak nazywa się część utworu powracająca między zwrotkami?",a:["Refren", "Coda", "Wstęp", "Mostek"],correct:0},
{q:"Która grupa nagrała „Take On Me”?",a:["a-ha", "Duran Duran", "Depeche Mode", "Tears for Fears"],correct:0},
{q:"Który kompozytor stworzył „Requiem” d-moll KV 626?",a:["Mozart", "Bach", "Brahms", "Schumann"],correct:0},
{q:"Jak nazywa się instrument klawiszowy, w którym dźwięk powstaje przez uderzanie młoteczków w struny?",a:["Fortepian", "Klawesyn", "Organy", "Akordeon"],correct:0},
{q:"Która artystka nagrała „Like a Prayer”?",a:["Madonna", "Cher", "Cyndi Lauper", "Whitney Houston"],correct:0},
{q:"Kto był gitarzystą zespołu Queen?",a:["Brian May", "Jimmy Page", "Eric Clapton", "Mark Knopfler"],correct:0},
{q:"Z jakiego kraju pochodzi zespół Rammstein?",a:["Austria", "Niemcy", "Szwajcaria", "Szwecja"],correct:1},
{q:"Jak nazywa się bardzo szybkie tempo w muzyce klasycznej?",a:["Adagio", "Presto", "Largo", "Andante"],correct:1},
{q:"Który artysta nagrał album „Graceland”?",a:["Paul Simon", "Billy Joel", "Bruce Springsteen", "Bob Dylan"],correct:0},
{q:"Który instrument ma ustnik i suwak?",a:["Puzon", "Trąbka", "Klarnet", "Saksofon"],correct:0},
{q:"Kto skomponował „Odgłosy wiosny”?",a:["Johann Strauss II", "Franz Lehár", "Johannes Brahms", "Franz Liszt"],correct:0},
{q:"Który zespół wydał album „Nevermind”?",a:["Nirvana", "Pearl Jam", "Metallica", "R.E.M."],correct:0},
{q:"Jak nazywa się zapis wysokości i czasu trwania dźwięków?",a:["Notacja muzyczna", "Libretto", "Improwizacja", "Kontrapunkt"],correct:0},
{q:"Która wokalistka była znana jako „Królowa Soulu”?",a:["Aretha Franklin", "Diana Ross", "Tina Turner", "Nina Simone"],correct:0},
{q:"Kto napisał muzykę do baletu „Dziadek do orzechów”?",a:["Piotr Czajkowski", "Igor Strawiński", "Siergiej Prokofiew", "Aram Chaczaturian"],correct:0},
{q:"Który instrument należy do rodziny instrumentów szarpanych?",a:["Harfa", "Flet", "Obój", "Tuba"],correct:0},
{q:"Która grupa nagrała „Seven Nation Army”?",a:["The White Stripes", "The Strokes", "Arctic Monkeys", "Muse"],correct:0},
{q:"Co oznacza określenie „crescendo”?",a:["Stopniowo coraz ciszej", "Stopniowo coraz głośniej", "Bardzo szybko", "Z powtórzeniem"],correct:1},
{q:"Który polski zespół nagrał album „Kryzysowa narzeczona”?",a:["Lady Pank", "Perfect", "Budka Suflera", "Maanam"],correct:0},
{q:"Kto skomponował „Taniec węgierski nr 5”?",a:["Johannes Brahms","Franz Schubert","Franz Liszt","Antonín Dvořák"],correct:0},
];
const finalQuestions = [
{q:"Który uczony wyjaśnił ruchy planet prawami powszechnego ciążenia?",a:["Galileusz", "Isaac Newton", "Johannes Kepler", "Albert Einstein"],correct:1},
{q:"Który kanał łączy Ocean Atlantycki z Oceanem Spokojnym?",a:["Sueski", "Koryncki", "Panamski", "Kiloński"],correct:2},
{q:"Kto napisał „Boską komedię”?",a:["Giovanni Boccaccio", "Dante Alighieri", "Francesco Petrarca", "Umberto Eco"],correct:1},
{q:"Który kompozytor stworzył balet „Święto wiosny”?",a:["Igor Strawiński", "Maurice Ravel", "Claude Debussy", "Sergei Prokofiew"],correct:0},
{q:"W którym roku upadł mur berliński?",a:["1987", "1989", "1991", "1993"],correct:1},
{q:"Jaka jest najmniejsza liczba pierwsza?",a:["0", "1", "2", "3"],correct:2},
{q:"Jak nazywa się jednostka światłości w układzie SI?",a:["Lumen", "Luks", "Kandela", "Wat"],correct:2},
{q:"Które morze nie ma wybrzeża i jest ograniczone prądami oceanicznymi?",a:["Morze Sargassowe", "Morze Czerwone", "Morze Barentsa", "Morze Koralowe"],correct:0},
{q:"Kto opracował jedną z pierwszych wersji układu okresowego pierwiastków?",a:["Antoine Lavoisier", "Dmitrij Mendelejew", "Niels Bohr", "Ernest Rutherford"],correct:1},
{q:"Kto namalował obraz „Trwałość pamięci” z miękkimi zegarami?",a:["René Magritte", "Salvador Dalí", "Joan Miró", "Paul Klee"],correct:1},
{q:"Jak nazywa się alfabet używany do zapisu języka koreańskiego?",a:["Kana", "Hangul", "Cyrylica", "Devanagari"],correct:1},
{q:"Kto odkrył penicylinę?",a:["Louis Pasteur", "Alexander Fleming", "Robert Koch", "Edward Jenner"],correct:1},
{q:"Który pierwiastek ma liczbę atomową 26?",a:["Miedź", "Żelazo", "Nikiel", "Kobalt"],correct:1},
{q:"Kto był pierwszą kobietą, która otrzymała Nagrodę Nobla?",a:["Lise Meitner", "Maria Skłodowska-Curie", "Dorothy Hodgkin", "Ada Lovelace"],correct:1},
{q:"Który pierwiastek ma symbol W?",a:["Wapń", "Wolfram", "Wanad", "Wodór"],correct:1},
{q:"Kto jako pierwszy opisał prawa dziedziczenia na podstawie doświadczeń z grochem?",a:["Charles Darwin", "Gregor Mendel", "Thomas Morgan", "Louis Pasteur"],correct:1},
{q:"Który traktat formalnie powołał do życia Unię Europejską?",a:["Traktat Rzymski", "Traktat z Maastricht", "Traktat z Lizbony", "Traktat z Nicei"],correct:1},
{q:"Jak nazywa się największy księżyc Neptuna?",a:["Tytan", "Tryton", "Europa", "Ganimedes"],correct:1},
{q:"Który język programowania stworzył Guido van Rossum?",a:["Java", "Python", "Ruby", "C"],correct:1},
{q:"W którym roku ukazała się pierwsza część „Władcy Pierścieni” w wydaniu książkowym?",a:["1949", "1954", "1957", "1961"],correct:1},
{q:"Który filozof był nauczycielem Aleksandra Wielkiego?",a:["Platon", "Arystoteles", "Sokrates", "Diogenes"],correct:1},
{q:"Jak nazywa się granica między skorupą ziemską a płaszczem?",a:["Nieciągłość Mohorovičicia", "Granica Gutenberga", "Granica Lehmann", "Linia Kármána"],correct:0},
{q:"Która rzeka przepływa przez Bagdad?",a:["Nil", "Tygrys", "Eufrat", "Jordan"],correct:1},
{q:"Kto skomponował operę „Wesele Figara”?",a:["Mozart", "Verdi", "Puccini", "Rossini"],correct:0},
{q:"Jaka jest jednostka oporu elektrycznego?",a:["Wolt", "Om", "Amper", "Farad"],correct:1},
{q:"Który astronom odkrył księżyce Jowisza obserwowane w 1610 roku?",a:["Tycho Brahe", "Galileusz", "Kopernik", "Kepler"],correct:1},
{q:"Jak nazywa się najstarszy zachowany epos literacki?",a:["Iliada", "Epos o Gilgameszu", "Eneida", "Mahabharata"],correct:1},
{q:"Które państwo ma stolicę w Thimphu?",a:["Nepal", "Bhutan", "Mongolia", "Laos"],correct:1},
{q:"Który proces odpowiada za powstawanie zorzy polarnej?",a:["Rozpraszanie światła", "Oddziaływanie cząstek wiatru słonecznego z atmosferą", "Załamanie promieni UV", "Aktywność sejsmiczna"],correct:1},
{q:"Kto był pierwszym sekretarzem generalnym ONZ?",a:["Dag Hammarskjöld", "Trygve Lie", "U Thant", "Kofi Annan"],correct:1},
{q:"Który kompozytor napisał cykl „Das wohltemperierte Klavier”?",a:["J.S. Bach", "Beethoven", "Chopin", "Liszt"],correct:0},
{q:"Jak nazywa się zjawisko, w którym światło zmienia kierunek przy przejściu między ośrodkami?",a:["Dyfrakcja", "Refrakcja", "Interferencja", "Dyspersja"],correct:1},
{q:"Który kraj posiada region autonomiczny Gagauzja?",a:["Gruzja", "Mołdawia", "Ukraina", "Rumunia"],correct:1},
{q:"Która część komórki zawiera większość materiału genetycznego u organizmów eukariotycznych?",a:["Rybosom", "Jądro komórkowe", "Aparat Golgiego", "Lizosom"],correct:1},
{q:"Kto napisał powieść „Imię róży”?",a:["Italo Calvino", "Umberto Eco", "Primo Levi", "Alberto Moravia"],correct:1},
{q:"Który metal jest głównym składnikiem brązu obok cyny?",a:["Żelazo", "Miedź", "Cynk", "Ołów"],correct:1},
{q:"Jak nazywa się najdłuższy łańcuch górski na lądzie?",a:["Himalaje", "Andy", "Alpy", "Góry Skaliste"],correct:1},
{q:"Który naukowiec sformułował zasadę nieoznaczoności?",a:["Niels Bohr", "Werner Heisenberg", "Erwin Schrödinger", "Max Born"],correct:1},
{q:"W jakim mieście podpisano traktaty kończące wojnę trzydziestoletnią?",a:["Wiedeń", "Münster i Osnabrück", "Paryż", "Utrecht"],correct:1},
{q:"Jak nazywa się nauka o monetach?",a:["Numizmatyka", "Epigrafika", "Heraldyka", "Paleografia"],correct:0},
{q:"Który instrument mierzy wilgotność powietrza?",a:["Barometr", "Higrometr", "Anemometr", "Sejsmograf"],correct:1},
{q:"Kto namalował „Panny z Avignon”?",a:["Pablo Picasso", "Henri Matisse", "Georges Braque", "Joan Miró"],correct:0},
{q:"Która cieśnina oddziela Europę od Afryki?",a:["Bosfor", "Gibraltar", "Dardanele", "Sycylijska"],correct:1},
{q:"Który enzym w ślinie rozpoczyna trawienie skrobi?",a:["Pepsyna", "Amylaza ślinowa", "Lipaza", "Trypsyna"],correct:1},
{q:"Jak nazywa się stolica Kazachstanu?",a:["Ałmaty", "Astana", "Taszkent", "Biszkek"],correct:1}
];
const polishPlaces = [
 ["Warszawa",52.2297,21.0122],["Kraków",50.0647,19.9450],["Łódź",51.7592,19.4550],["Wrocław",51.1079,17.0385],
 ["Poznań",52.4064,16.9252],["Gdańsk",54.3520,18.6466],["Szczecin",53.4285,14.5528],["Lublin",51.2465,22.5684],
 ["Białystok",53.1325,23.1688],["Katowice",50.2649,19.0238],["Rzeszów",50.0412,21.9991],["Toruń",53.0138,18.5984],
 ["Bydgoszcz",53.1235,18.0084],["Olsztyn",53.7784,20.4801],["Kielce",50.8661,20.6286],["Opole",50.6751,17.9213],
 ["Zielona Góra",51.9356,15.5062],["Gorzów Wielkopolski",52.7368,15.2288],["Częstochowa",50.8118,19.1203],
 ["Radom",51.4027,21.1471],["Płock",52.5463,19.7065],["Siedlce",52.1677,22.2901],["Przemyśl",49.7839,22.7678],
 ["Jasło",49.7451,21.4725],["Wieluń",51.2209,18.5690],["Kołaczyce",49.8072,21.4344],["Sieklówka",49.8060,21.3900],
 ["Zakopane",49.2992,19.9496],["Krosno",49.6887,21.7706],["Sanok",49.5557,22.2056],["Tarnów",50.0121,20.9858],
 ["Nowy Sącz",49.6175,20.7153],["Sandomierz",50.6827,21.7489],["Malbork",54.0359,19.0266],["Hel",54.6084,18.8013],
 ["Świnoujście",53.9100,14.2471],["Karpacz",50.7767,15.7550],["Bielsko-Biała",49.8224,19.0584],["Gliwice",50.2945,18.6714],
 ["Legnica",51.2070,16.1553],["Gniezno",52.5348,17.5826],["Kazimierz Dolny",51.3227,21.9457],["Łeba",54.7600,17.5560],
 ["Augustów",53.8432,22.9798],["Ełk",53.8280,22.3647],["Bieszczady - Ustrzyki Dolne",49.4300,22.5930],
 ["Oświęcim",50.0344,19.2097],["Wadowice",49.8835,19.4929],["Zamość",50.7231,23.2519],["Bolesławiec",51.2642,15.5697]
];
const maps = polishPlaces.map(([name,lat,lon])=>({name,lat,lon,q:`Wskaż na mapie Polski: ${name}.`}));
const escapeQuestions = [
{q:"W sejfie jest trzycyfrowy kod. Pierwsza cyfra to 2, druga jest dwa razy większa od pierwszej, a trzecia jest sumą dwóch poprzednich. Jaki jest kod?",answer:"468"},
{q:"Na stole leżą 3 czerwone, 4 niebieskie i 5 zielonych kluczy. Ile kluczy trzeba wyjąć po ciemku, aby mieć pewność, że dwa będą tego samego koloru?",answer:"4"},
{q:"Ciąg liczb: 2, 6, 12, 20, 30, ?. Jaka liczba jest następna?",answer:"42"},
{q:"Masz 8 monet, jedna jest lżejsza. Ile minimalnie ważeń na wadze szalkowej wystarczy, by ją znaleźć?",answer:"2"},
{q:"Ojciec ma 40 lat, a syn 10. Za ile lat ojciec będzie dwa razy starszy od syna?",answer:"20"},
{q:"W pokoju są 4 kąty. W każdym kącie siedzi kot. Każdy kot widzi 3 koty. Ile jest kotów?",answer:"4"},
{q:"Zegar wybija 6 razy w 5 sekund. Ile sekund zajmie mu wybicie 12 razy, przy tym samym odstępie?",answer:"11"},
{q:"Masz zapałkę, świecę, lampę naftową i kominek. Co zapalisz jako pierwsze?",answer:"zapałkę"},
{q:"Która liczba nie pasuje do ciągu: 3, 5, 7, 9, 11, 13?",answer:"9"},
{q:"W koszu jest 10 jabłek. Zabierasz 3. Ile jabłek masz?",answer:"3"},
{q:"Pociąg elektryczny jedzie na północ, a wiatr wieje na południe. W którą stronę leci dym?",answer:"nie ma dymu"},
{q:"Masz dwa sznurki. Każdy spala się dokładnie godzinę, ale nierównomiernie. Jak odmierzyć dokładnie 45 minut? Podaj czas, który upłynie do chwili zakończenia pomiaru.",answer:"45 minut",accepted:["45 minut","45","trzy kwadranse"]},
{q:"Ciąg liter to pierwsze litery polskich nazw kolejnych miesięcy: S, L, M, K, M, C, L, S, W, P, L, ?. Jaka litera oznacza grudzień?",answer:"g",accepted:["g","grudzien","grudzień"]},
{q:"W szyfrze każda litera jest przesunięta o jedną dalej w alfabecie: DOM zapisano jako EPN. Jak zapisano KOT?",answer:"lpu"},
{q:"Napełniasz 5-litrowe naczynie i przelewasz wodę do pełna do naczynia 3-litrowego. Ile litrów zostaje w pierwszym naczyniu?",answer:"2 litry"},
{q:"Trzy osoby wpłaciły po 10 zł za pokój. Otrzymały łącznie 3 zł zwrotu, a boy zatrzymał 2 zł. Ile ostatecznie zapłaciła każda osoba i ile zatrzymał boy?",answer:"9 zł i 2 zł",accepted:["9 zł i 2 zł","9 i 2","po 9 zł, boy 2 zł","27 zł i 2 zł"]},
{q:"W pudełku są skarpety czarne i białe. Ile skarpet trzeba wyjąć bez patrzenia, aby mieć parę w jednym kolorze?",answer:"3"},
{q:"Jest 17 owiec. Wszystkie oprócz 9 uciekły. Ile zostało?",answer:"9"},
{q:"Ciąg: 1, 1, 2, 3, 5, 8, ?. Jaka liczba jest następna?",answer:"13"},
{q:"Masz 9 identycznie wyglądających kulek, jedna jest cięższa. Ile ważeń na wadze szalkowej wystarczy, by ją znaleźć?",answer:"2"},
{q:"W windzie jedzie 5 osób. Na pierwszym piętrze wysiadają 2 i wsiadają 4, na drugim wysiadają 3. Ile osób jedzie dalej?",answer:"4"},
{q:"W pokoju są trzy przełączniki, a za zamkniętymi drzwiami jedna żarówka. Możesz wejść do pokoju tylko raz. Jak rozpoznać właściwy przełącznik?",answer:"włącz pierwszy na kilka minut, wyłącz go, włącz drugi i wejdź; świecąca to drugi, ciepła zgaszona to pierwszy, zimna to trzeci"},
{q:"Ile razy można odjąć 10 od 100?",answer:"raz"},
{q:"Na gałęzi siedziało 7 ptaków. Myśliwy strzelił. Ile ptaków zostało na gałęzi?",answer:"żaden"},
{q:"Masz 6 szklanek: trzy pełne stoją obok trzech pustych. Jak jednym ruchem sprawić, by pełne i puste stały na przemian?",answer:"przelać zawartość drugiej szklanki do piątej"},
{q:"Ciąg: 4, 9, 16, 25, 36, ?. Jaka liczba jest następna?",answer:"49"},
{q:"Ciąg: 81, 27, 9, 3, ?. Jaka liczba jest następna?",answer:"1"},
{q:"Mam 3 dziesiątki i 4 jedności. Jestem liczbą parzystą. Jaka to liczba?",answer:"34"},
{q:"Dwie matki i dwie córki zjadły po jednym jabłku, a zniknęły tylko trzy jabłka. Ile osób było przy stole?",answer:"3"},
{q:"W szufladzie jest 5 par czarnych rękawiczek. Ile rękawiczek trzeba wyjąć w ciemności, by mieć pewność, że masz parę?",answer:"11"},
{q:"Jeśli 5 maszyn robi 5 przedmiotów w 5 minut, ile czasu potrzebuje 100 maszyn na 100 przedmiotów?",answer:"5 minut"},
{q:"Ciąg: 1, 4, 9, 16, 25, ?. Jaka liczba jest następna?",answer:"36"},
{q:"Jaka liczba powinna zastąpić znak zapytania: 2, 3, 5, 8, 13, ?",answer:"21"},
{q:"W pokoju są 4 ściany, każda skierowana na południe. Obok przechodzi niedźwiedź. Jakiego jest koloru?",answer:"biały"},
{q:"Masz 12 świec. Zdmuchujesz 4. Ile świec zostanie na końcu, jeśli pozostałe się wypalą?",answer:"4"},
{q:"Ile miesięcy ma 28 dni?",answer:"12"},
{q:"Ciąg: 100, 90, 81, 73, 66, ?. Jaka liczba jest następna?",answer:"60"},
{q:"W koszyku jest 6 gruszek. Rozdziel je między 6 osób tak, by jedna gruszka została w koszyku. Jak to zrobić?",answer:"ostatnia osoba dostaje koszyk z gruszką"},
{q:"Jestem liczbą dwucyfrową. Cyfra dziesiątek jest o 3 większa od cyfry jedności, a suma cyfr wynosi 9. Jaka to liczba?",answer:"63"},
{q:"Jeśli pojutrze jest sobota, jaki dzień jest dzisiaj?",answer:"czwartek"},
{q:"Masz 3 pudełka: jabłka, gruszki i mieszane. Wszystkie etykiety są błędne. Z którego pudełka wyjmiesz jeden owoc, by poprawnie oznaczyć wszystkie?",answer:"z mieszanego"},
{q:"Ciąg: 5, 10, 20, 40, ?. Jaka liczba jest następna?",answer:"80"},
{q:"Ile krawędzi ma sześcian?",answer:"12"},
{q:"Jeżeli 3 koty łapią 3 myszy w 3 minuty, ile czasu potrzebuje 1 kot na złapanie 1 myszy?",answer:"3 minuty"},
{q:"W pokoju pali się 10 żarówek. 2 się przepaliły. Ile żarówek nadal jest w pokoju?",answer:"10"},
{q:"Ciąg: 2, 5, 10, 17, 26, ?. Jaka liczba jest następna?",answer:"37"},
{q:"Ojciec jest trzy razy starszy od córki. Razem mają 48 lat. Ile lat ma córka?",answer:"12"},
{q:"Na parkingu stoją 4 samochody i 3 motocykle. Ile jest kół, zakładając, że nic nie ma koła zapasowego?",answer:"22"},
{q:"W pudełku są 2 czerwone i 2 niebieskie kule. Ile kul trzeba wyjąć, by mieć pewność, że jedna będzie czerwona?",answer:"3"},
{q:"Jaka liczba jest o 25% większa od 80?",answer:"100"},
{q:"Ciąg: 7, 14, 28, 56, ?. Jaka liczba jest następna?",answer:"112"},
{q:"Zegar spieszy się o 5 minut na godzinę. O ile minut będzie się spieszył po 6 godzinach?",answer:"30"},
{q:"Masz 20 zł w monetach po 2 zł. Ile monet posiadasz?",answer:"10"},
{q:"W klasie jest 24 uczniów. Połowa to dziewczęta, a jedna trzecia chłopców nosi okulary. Ilu chłopców nie nosi okularów?",answer:"8"},
{q:"Jaka jest połowa jednej czwartej liczby 80?",answer:"10"},
{q:"Ciąg: 3, 6, 11, 18, 27, ?. Jaka liczba jest następna?",answer:"38"},
{q:"W akwarium jest 8 ryb. Dwie utonęły. Ile ryb pozostało w akwarium?",answer:"8"},
{q:"Jeśli 4 ołówki kosztują 12 zł, ile kosztuje 7 ołówków w tej samej cenie?",answer:"21 zł"},
{q:"Jaka liczba jest jednocześnie większa od 20 i mniejsza od 30, podzielna przez 3 i 4?",answer:"24"},
{q:"W pudełku są 3 czerwone, 3 zielone i 3 niebieskie klocki. Ile trzeba wyjąć, by mieć pewność, że dwa będą w tym samym kolorze?",answer:"4"},
{q:"Ciąg: 64, 32, 16, 8, ?. Jaka liczba jest następna?",answer:"4"},
{q:"Jeśli 10 osób wymienia się uściskami dłoni, każdy z każdym dokładnie raz, ile uścisków nastąpi?",answer:"45"},
{q:"Masz naczynie 5-litrowe i 3-litrowe. Jak odmierzyć dokładnie 4 litry?",answer:"napełnić 5 l, przelać do 3 l, opróżnić 3 l, przelać pozostałe 2 l do 3 l, ponownie napełnić 5 l i dolać 1 l do pełna; w 5-litrowym zostaną 4 l"},
{q:"W szyfrze A=1, B=2 itd. jaki wynik daje suma liter CAT?",answer:"24"},
{q:"Ciąg: 1, 8, 27, 64, ?. Jaka liczba jest następna?",answer:"125"},
{q:"Masz 15 zapałek. Zabierasz 4. Ile zapałek masz?",answer:"4"},
{q:"Jeśli dziś jest poniedziałek, jaki dzień tygodnia będzie za 100 dni?",answer:"środa"},
{q:"W sali jest 5 rzędów po 6 krzeseł. Ile jest krzeseł?",answer:"30"},
{q:"Która liczba jest brakująca: 11, 22, 33, ?, 55?",answer:"44"},
{q:"W worku są kule ponumerowane od 1 do 10. Ile kul trzeba wyjąć, by mieć pewność, że suma dwóch wyjętych numerów jest parzysta?",answer:"3"},
{q:"Masz 3 litry soku i butelkę o pojemności 1 litra. Ile pełnych butelek napełnisz?",answer:"3"},
{q:"Jeśli 2 + 2 × 3 = ?, jaki wynik otrzymasz zgodnie z kolejnością działań?",answer:"8"},
{q:"Ciąg: 13, าม 11, 9, 7, ?. Jaka liczba jest następna?",answer:"5"},
{q:"Ciąg: 13, 11, 9, 7, ?. Jaka liczba jest następna?",answer:"5"},
{q:"W pokoju są 3 lampy, każda ma 2 żarówki. Ile żarówek jest w pokoju?",answer:"6"}
];
const drawWords = ["smok ziejący ogniem", "zamek na wzgórzu", "statek kosmiczny", "wulkan w trakcie erupcji", "rower z koszem", "żyrafa w okularach", "tęcza nad domem", "latarnia morska podczas sztormu", "rakieta startująca w kosmos", "dinozaur na deskorolce", "karuzela w wesołym miasteczku", "robot kuchenny", "podwodna łódź", "kot w koronie", "pies astronauta", "samochód przyszłości", "most wiszący", "tajemnicza wyspa", "lodowy pałac", "pociąg parowy", "balon na ogrzane powietrze", "sowa na gałęzi", "statek piracki", "skarb w skrzyni", "rycerz na koniu", "magiczna różdżka", "czarodziejskie drzewo", "księżyc z twarzą", "słonecznik w doniczce", "żaglówka na jeziorze", "wieloryb pod wodą", "motyl na kwiatku", "pszczoła w ulu", "rak na plaży", "pingwin na lodzie", "lis w lesie", "jeż z jabłkiem", "żółw na rolkach", "samolot pasażerski", "helikopter ratunkowy", "tramwaj w mieście", "wieża zegarowa", "namiot w górach", "wodospad", "jaskinia ze stalaktytami", "wielki parasol", "latawiec na wietrze", "bałwan w szaliku", "choinka z prezentami", "dynia na Halloween", "tort urodzinowy", "pizza z ananasem", "kubek gorącej czekolady", "lodowy deser", "kanapka potwór", "gitara elektryczna", "perkusja na scenie", "fortepian w sali koncertowej", "mikrofon gwiazdy rocka", "słuchawki", "aparat fotograficzny", "książka z zakładką", "otwarta walizka", "zegarek kieszonkowy", "klucz do tajemniczych drzwi", "kompas", "teleskop", "mikroskop", "laboratorium naukowca", "domek na drzewie", "zamek z piasku", "basen z trampoliną", "boisko piłkarskie", "koszykarz wykonujący wsad", "medal olimpijski", "rakieta tenisowa", "narty i kijki", "deska surfingowa", "kajak na rzece", "motocykl wyścigowy", "traktor na polu", "koparka na budowie", "półka pełna książek", "parowóz na moście", "wiejski wiatrak", "latarnia uliczna", "fontanna na rynku", "wielki zegar", "góra z flagą na szczycie", "jaskrawy kaktus", "drzewo z domkiem dla ptaków", "ogromny klucz", "magiczna księga", "smaczny arbuz", "ananas w kapeluszu", "uśmiechnięta chmura", "burza z piorunami", "planeta z pierścieniami", "kosmiczny łazik", "stacja kosmiczna"];

function code() { return crypto.randomBytes(3).toString("hex").toUpperCase(); }
function cleanName(s) { return String(s || "Gracz").trim().slice(0, 18) || "Gracz"; }
function normalize(s) {
  return String(s || "").trim().toLocaleLowerCase("pl")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
}
function stopTimer(r) { if (r.timer) clearInterval(r.timer); r.timer = null; }
function addPoints(r, id, n) { const p = r.players.get(id); if (p) p.score += n; }

function safeQuestion(r, socket) {
  const q = r.question;
  if (!q) return null;
  const out = { type: q.type, text: q.text, answers: q.answers || null };
  if (q.type === "draw" && socket.data.role === "player") {
    out.text = "Narysuj: " + q.word;
    out.submitted = r.drawings.some(d => d.questionIndex === r.questionIndex && d.playerId === socket.id);
  } else if (q.type === "draw") {
    out.text = "Uczestnicy tworzą rysunki. Prace zostaną pokazane po zakończeniu rundy.";
  }
  return out;
}
function publicRoom(r, socket) {
  const drawingsVisible = rounds[r.roundIndex]?.id === "draw" && (r.phase === "question" || r.phase === "score");
  return {
    code: r.code, phase: r.phase, roundIndex: r.roundIndex, round: rounds[r.roundIndex],
    players: [...r.players.values()].map(p => ({ id:p.id, name:p.name, score:p.score, online:p.online })),
    question: safeQuestion(r, socket), questionIndex: r.questionIndex, timeLeft: r.timeLeft,
    drawings: drawingsVisible ? r.drawings.map(({playerId, name, data, questionIndex}) => ({playerId, name, data, questionIndex, votes:Object.values(r.drawVotes).filter(v=>v===playerId).length})) : [],
    myDrawingVote: r.drawVotes[socket.id] || null,
    message: r.message, answered: r.answered.has(socket.id),
    hostConnected: !!r.hostSocket
  };
}
function emitRoom(r) {
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.room === r.code) socket.emit("state", publicRoom(r, socket));
  }
}
function nextQuestion(r) {
  const cfg = rounds[r.roundIndex];
  if (r.questionIndex + 1 >= cfg.count) {
    stopTimer(r);
    r.phase = "score";
    if (cfg.id === "draw") {
      const totals = {};
      Object.values(r.drawVotes).forEach(target => totals[target] = (totals[target] || 0) + 1);
      for (const [playerId, votes] of Object.entries(totals)) addPoints(r, playerId, votes * 25);
    }
    r.question = null;
    r.message = "Koniec konkurencji!";
    emitRoom(r);
    r.scoreTimer = setTimeout(() => {
      if (!rooms.has(r.code) || r.phase !== "score") return;
      if (r.roundIndex < rounds.length - 1) { r.roundIndex++; startRound(r); }
      else { r.phase = "finished"; r.message = "Mamy zwycięzcę!"; emitRoom(r); }
    }, 9000);
  } else {
    setQuestion(r);
    emitRoom(r);
  }
}
function shuffledIndices(length) {
  const a = Array.from({length}, (_,i)=>i);
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function setQuestion(r) {
  r.questionIndex++;
  r.answered = new Set();
  const id = rounds[r.roundIndex].id;
  if (id === "quiz" || id === "final" || id === "music") {
    const pool = id === "quiz" ? quiz : id === "music" ? musicQuestions : finalQuestions;
    const order = r.questionOrders[id] || (r.questionOrders[id] = shuffledIndices(pool.length));
    const item = pool[order[r.questionIndex % order.length]];
    r.question = { type:"choice", text:item.q, answers:item.a, correct:item.correct };
  } else if (id === "map") {
    const order = r.questionOrders.map || (r.questionOrders.map = shuffledIndices(maps.length));
    const item = maps[order[r.questionIndex % order.length]];
    r.question = { type:"map", text:item.q, target:{lat:item.lat,lon:item.lon,name:item.name} };
  } else if (id === "escape") {
    const order = r.questionOrders.escape || (r.questionOrders.escape = shuffledIndices(escapeQuestions.length));
    const item = escapeQuestions[order[r.questionIndex % order.length]];
    r.question = { type:"text", text:item.q, answer:item.answer };
  } else if (id === "draw") {
    r.question = { type:"draw", text:"Rysowanie", word:drawWords[(r.questionIndex + r.drawWordOffset) % drawWords.length] };
  }
  r.timeLeft = rounds[r.roundIndex].duration;
  r.phase = "question";
}
function startRound(r) {
  stopTimer(r);
  if (r.scoreTimer) clearTimeout(r.scoreTimer);
  r.questionIndex = -1;
  r.message = "Zaczynamy: " + rounds[r.roundIndex].title;
  if (rounds[r.roundIndex].id === "draw") {
    r.drawings = [];
    r.drawVotes = {};
    r.drawWordOffset = Math.floor(Math.random() * drawWords.length);
  }
  setQuestion(r);
  emitRoom(r);
  r.timer = setInterval(() => {
    if (r.phase !== "question") return;
    r.timeLeft--;
    if (r.timeLeft <= 0) nextQuestion(r);
    else emitRoom(r);
  }, 1000);
}
function createRoom(socket) {
  let c; do { c = code(); } while (rooms.has(c));
  const r = { code:c, players:new Map(), hostSocket:socket.id, phase:"lobby", roundIndex:0,
    questionIndex:-1, question:null, timeLeft:0, drawings:[], drawVotes:{}, drawWordOffset:0, questionOrders:{},
    message:"Czekamy na uczestników", timer:null, scoreTimer:null, answered:new Set() };
  rooms.set(c,r); socket.join(c); socket.data.role="host"; socket.data.room=c;
  socket.emit("state", publicRoom(r, socket));
  return r;
}
io.on("connection", socket => {
  socket.on("createRoom", (_, cb) => { const r=createRoom(socket); cb?.({ok:true,code:r.code}); });
  socket.on("joinRoom", ({code:raw,name}, cb) => {
    const c=String(raw||"").toUpperCase().trim(), r=rooms.get(c);
    if (!r || r.phase !== "lobby") return cb?.({ok:false,error:"Pokój nie istnieje albo gra już trwa."});
    const id=socket.id;
    r.players.set(id,{id,name:cleanName(name),score:0,online:true});
    socket.join(c); socket.data.role="player"; socket.data.room=c;
    cb?.({ok:true,id}); emitRoom(r);
  });
  socket.on("startGame", () => {
    const r=rooms.get(socket.data.room);
    if (!r || socket.data.role!=="host" || r.phase!=="lobby" || !r.players.size) return;
    startRound(r);
  });
  socket.on("answer", ({value}, cb) => {
    const r=rooms.get(socket.data.room);
    if (!r || r.phase!=="question" || socket.data.role!=="player" || r.answered.has(socket.id)) return;
    const q=r.question, round=rounds[r.roundIndex].id;
    let correct=false, points=0;
    if (q?.type==="choice") correct=Number(value)===q.correct;
    if (q?.type==="text") {
      const accepted = [q.answer, ...(q.accepted || [])].map(normalize);
      correct = accepted.includes(normalize(value));
    }
    let distanceKm = null;
    if (q?.type==="map" && value && q.target) {
      const lat=Number(value.lat), lon=Number(value.lon);
      if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180){
        const rad=x=>x*Math.PI/180, dLat=rad(q.target.lat-lat), dLon=rad(q.target.lon-lon);
        const a=Math.sin(dLat/2)**2+Math.cos(rad(lat))*Math.cos(rad(q.target.lat))*Math.sin(dLon/2)**2;
        distanceKm=6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
        correct=distanceKm<=10; points=Math.max(0,Math.round(150-distanceKm*2));
      }
    }
    if (correct) points = points || (round==="final" ? 200 : 100);
    r.answered.add(socket.id);
    addPoints(r,socket.id,points);
    socket.emit("answerResult",{correct,points,distanceKm,targetName:q?.target?.name});
    emitRoom(r);
    if (r.answered.size >= r.players.size) nextQuestion(r);
  });
  socket.on("voteDrawing", ({playerId}, cb) => {
    const r=rooms.get(socket.data.room);
    if (!r || socket.data.role!=="player" || r.phase!=="question" || rounds[r.roundIndex].id!=="draw")
      return cb?.({ok:false,error:"Głosowanie nie jest teraz dostępne."});
    if (playerId===socket.id) return cb?.({ok:false,error:"Nie można głosować na własny rysunek."});
    if (!r.drawings.some(d=>d.playerId===playerId && d.questionIndex===r.questionIndex))
      return cb?.({ok:false,error:"Ten rysunek nie jest dostępny."});
    if (r.drawVotes[socket.id]) return cb?.({ok:false,error:"Twój głos został już oddany."});
    r.drawVotes[socket.id]=playerId;
    cb?.({ok:true});
    emitRoom(r);
  });
  socket.on("submitDrawing", ({data}, cb) => {
    const r=rooms.get(socket.data.room);
    if (!r || socket.data.role!=="player" || r.phase!=="question" || rounds[r.roundIndex].id!=="draw") return cb?.({ok:false,error:"Ta runda już się skończyła."});
    if (r.drawings.some(d=>d.questionIndex===r.questionIndex && d.playerId===socket.id)) return cb?.({ok:false,error:"Rysunek został już zapisany."});
    if (typeof data!=="string" || !data.startsWith("data:image/png;base64,") || data.length>5_000_000) return cb?.({ok:false,error:"Nie udało się zapisać rysunku. Spróbuj ponownie."});
    const player=r.players.get(socket.id);
    r.drawings.push({playerId:socket.id,name:player?.name||"Gracz",data,questionIndex:r.questionIndex});
    r.answered.add(socket.id);
    addPoints(r,socket.id,50);
    cb?.({ok:true});
    socket.emit("answerResult",{correct:true,points:50,message:"Rysunek zapisany! Zobaczycie go po rundzie."});
    emitRoom(r);
    // Keep the drawing round open until the timer ends so everyone can view and vote.
  });
  socket.on("disconnect", () => {
    const c=socket.data.room, r=rooms.get(c); if (!r) return;
    if (socket.data.role==="player" && r.players.has(socket.id)) r.players.get(socket.id).online=false;
    if (r.hostSocket===socket.id) r.hostSocket=null;
    emitRoom(r);
  });
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("Wielki Teleturniej działa na porcie "+PORT));
