/** The word alone: "Used" and "/USED/", not "unused". */
const USED = /(?<![a-zа-яөүё0-9])used(?![a-zа-яөүё0-9])/i;

/** True when a shop's title says that the device is used. No imports here: the page's JavaScript holds this file. */
export const saysUsed = (title: string) => USED.test(title);
