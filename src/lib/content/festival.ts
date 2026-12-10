import guest1 from "$lib/assets/underparty/guests/guest-1.webp";
import guest2 from "$lib/assets/underparty/guests/guest-2.webp";
import guest3 from "$lib/assets/underparty/guests/guest-3.webp";
import guest4 from "$lib/assets/underparty/guests/guest-4.webp";

export interface FestivalCard {
	title: string;
	description: string;
	image?: string;
	href?: string;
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
	ticketsUrl: "",
	media: "/imgs/underparty",
};

// Add the approved images and links when each announcement is published.
export const guests: FestivalCard[] = [];
export const guestPlaceholders = [guest1, guest2, guest3, guest4];

// Match these keys to the TicketSystem type IDs for each event. The current IDs belong to ИНДИКОН 2.0.
export const ticketFeatures: Partial<Record<number, readonly string[]>> = {
	171: ["Физическая Билет-Открытка"],
	172: [
		"Физическая Билет-Открытка + Набор мерча (открытка перевёртыш, стикерпак, значок побольше, плакат) + Ранний вход в 11:00 + Участие в автограф сессиях",
	],
	173: [
		"Физическая Билет-Открытка",
		"Набор мерча (открытка перевёртыш, стикерпак, значок побольше, плакат) + брелок, блокнот, стенд, стикерпак вип, резиновый браслет",
		"Ранний вход",
		"Участие в автограф сессиях + Вип зона + Вип турниры",
	],
	174: [
		"Благодарности с главной сцены на открытии",
		"Физическая Билет-Открытка",
		"Набор мерча (открытка перевёртыш, стикерпак, значок побольше, плакат, брелок, блокнот, стенд, стикерпак вип, резиновый браслет) + Значок Биг Биг, кружка, шоппер, фигурка, ланьярд с бейджиком, набор сладостей",
		"Ранний вход",
		"Участие в автограф сессиях",
		"Вип зона",
		"Вип турниры + Контент для спонсоров на сцене",
	],
	175: [
		"Огромные благодарности с главной сцены на открытии",
		"Набор мерча (открытка перевёртыш, стикерпак, значок побольше, плакат, брелок, блокнот, стенд, стикерпак вип, резиновый браслет, Значок Биг Биг, кружка, шоппер, фигурка, ланьярд с бейджиком, набор сладостей) + (Термос, футболка, носки, шарф от бабушки организатора)",
		"Ранний вход",
		"Участие в автограф сессиях",
		"Вип зона",
		"Вип турниры",
		"Контент для спонсоров на сцене + Главный организатор на открытии зачитает любое написанное вами предложение (в рамках регламента)",
	],
};

export const socialLinks = [
	{ label: "Telegram", href: festival.telegram },
	{ label: "ВКонтакте", href: festival.vk },
];

export const applications: FestivalCard[] = [
	{ title: "Участники", description: "Для тех, кто хочет представить свой проект или стенд на фестивале." },
	{ title: "Выступающие", description: "Для тех, кто хочет выступить на сцене UnderParty." },
	{ title: "Волонтёры", description: "Для тех, кто хочет помочь команде провести фестиваль." },
];
