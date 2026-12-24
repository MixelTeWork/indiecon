import cosplay from "$lib/assets/underparty/sections/cosplay.webp";
import market from "$lib/assets/underparty/sections/market.webp";

export interface FestivalCard {
	title: string;
	description?: string;
	image?: string;
	href?: string;
}

export interface TicketSales {
	saleKey: string;
	eventId: number;
	paymentOrigins: string[];
}

export const festival = {
	name: "UnderParty",
	domain: "https://underparty.ru",
	dates: "20–21 марта",
	shortDates: "20.03 – 21.03",
	year: 2027,
	city: "Москва",
	venue: "ДК «Нагорный»",
	address: "Электролитный проезд, 3, корп. 1",
	age: "14+",
	description: [
		"UnderParty — это фестиваль для фанатов игр Undertale и Deltarune!",
		"Сцены, наполненные контентом, игровые зоны и маркет, спецгости и куча интерактивов — на нашем фестивале точно будет чем заняться!",
	],
	vk: "https://vk.com/undertalemsk",
	telegram: "https://t.me/underparty_msk",
	contact: "event.determination@gmail.com",
	refundDeadline: "17 марта 2027 года",
	ticketsUrl: "",
	sales: {
		saleKey: "df7385a6cc194d129929091a814f77bd",
		eventId: 43,
		paymentOrigins: ["https://securepayecom.com"],
	},
	media: "/imgs/underparty",
};

// Add the approved images and links when each announcement is published.
export const guests: FestivalCard[] = [];

export interface FeatureList {
	included?: string[];
	extra?: string[];
}

interface TicketFeatures {
	heart: string;
	benefits: FeatureList;
	gifts?: FeatureList;
}

const postcard = ["Открытка для всех"];
const unusualGifts = ["Двусторонняя открытка", "Значок", "Стикерпак", "Плакат А4", "Карточка", "Брелок"];
const enjoyerGifts = ["Значок побольше", "Стенд", "Блокнот", "Стикерпак ВИП", "Резиновый браслет"];
const oldGifts = ["Значок Биг Биг", "Кружка", "Шоппер", "Ланьярд с бейджем", "Набор сладостей", "Фигурка", "Пин"];

const regular = { heart: "#003cff", benefits: { included: postcard } };
const unusual = {
	heart: "#00c000",
	benefits: { extra: ["Ранний вход"] },
	gifts: { included: postcard, extra: unusualGifts },
};

// Date variants with the same description share one object, keyed by TicketSystem type ID.
export const ticketFeatures: Partial<Record<number, TicketFeatures>> = {
	223: regular,
	224: regular,
	225: regular,
	226: unusual,
	227: unusual,
	228: unusual,
	229: {
		heart: "#d535d9",
		benefits: { included: ["Ранний вход"], extra: ["Доступ в ВИП-зону"] },
		gifts: { included: [...postcard, ...unusualGifts], extra: enjoyerGifts },
	},
	230: {
		heart: "#ffff00",
		benefits: {
			included: ["Доступ в ВИП-зону"],
			extra: ["Вход без очереди", "Благодарности со сцены на открытии", "Спонсорский контент"],
		},
		gifts: { included: [...postcard, ...unusualGifts, ...enjoyerGifts], extra: oldGifts },
	},
	231: {
		heart: "#ff0000",
		benefits: {
			included: ["Вход без очереди", "Спонсорский контент", "Доступ в ВИП-зону"],
			extra: [
				"Огромные благодарности со сцены на открытии",
				"Главный организатор на открытии скажет любое написанное вами предложение (в заданных рамках)",
			],
		},
		gifts: {
			included: [...postcard, ...unusualGifts, ...enjoyerGifts, ...oldGifts],
			extra: ["Футболка", "Носки", "Вязаный подарок от бабушки организатора", "Термос"],
		},
	},
};

export const socialLinks = [
	{ label: "Telegram", href: festival.telegram },
	{ label: "ВКонтакте", href: festival.vk },
];

export const applications: FestivalCard[] = [
	{ title: "Набор маркета", image: market, href: "https://forms.gle/bAjH4e7xeushDG2m6" },
	{ title: "Набор косплея", image: cosplay, href: "https://up27.cosplay2.ru/" },
];
