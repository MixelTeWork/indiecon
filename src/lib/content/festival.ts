export interface FestivalCard {
	title: string;
	description: string;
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
		"Сцены, наполненные контентом, гейм- и маркет-зоны, спецгости и куча интерактивов — на нашем фестивале точно будет чем заняться!",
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

// Add approved descriptions by TicketSystem type ID for this festival.
export const ticketFeatures: Partial<Record<number, readonly string[]>> = {};

export const socialLinks = [
	{ label: "Telegram", href: festival.telegram },
	{ label: "ВКонтакте", href: festival.vk },
];

export const applications: FestivalCard[] = [
	{ title: "Участники", description: "Для тех, кто хочет представить свой проект или стенд на фестивале." },
	{ title: "Выступающие", description: "Для тех, кто хочет выступить на сцене UnderParty." },
	{ title: "Волонтёры", description: "Для тех, кто хочет помочь команде провести фестиваль." },
];
