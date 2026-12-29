/** Obsidian 1.16.2 原生手机界面会把 ItemView 动作收进“更多选项”。
 *  与旧移动端/桌面分流：仅当平台为手机且宿主报告原生 chrome 正在显示时走宿主菜单。 */
import type { Menu, MenuItem } from "obsidian";
import type { SortDir, SortKey, SortMode } from "./types";

export function usesHostNativeViewActions(app: unknown, isMobile: boolean): boolean {
	if (!isMobile) return false;
	const nativeChrome = (app as {
		nativeChrome?: { isShown?: () => boolean };
	} | null | undefined)?.nativeChrome;
	return typeof nativeChrome?.isShown === "function" && nativeChrome.isShown();
}

/** 视图动作的统一顺序：全部刷新 → 打开设置 → 排序 → 全部展开/收起。
 *  旧界面按此顺序渲染自建工具行，原生手机按此顺序加入宿主“更多选项”。 */
export const QUOTA_VIEW_ACTION_ORDER = [
	"refresh",
	"settings",
	"sort",
	"collapse",
] as const;

export type QuotaViewAction = (typeof QUOTA_VIEW_ACTION_ORDER)[number];

export interface SortMenuLabels {
	sortProviderAsc: string;
	sortProviderDesc: string;
	sortUsageDesc: string;
	sortUsageAsc: string;
	sortResetAsc: string;
	sortResetDesc: string;
}

/** 排序项的三组六向选项；旧工具行的弹出 Menu 与原生“更多选项”的子菜单共用。 */
export function populateSortMenu(
	menu: Menu,
	current: SortMode,
	labels: SortMenuLabels,
	onSelect: (key: SortKey, dir: SortDir) => void,
): void {
	const add = (label: string, key: SortKey, dir: SortDir): void => {
		menu.addItem((item) =>
			item
				.setTitle(label)
				.setChecked(current.key === key && current.dir === dir)
				.onClick(() => onSelect(key, dir)),
		);
	};
	add(labels.sortProviderAsc, "provider", "asc");
	add(labels.sortProviderDesc, "provider", "desc");
	menu.addSeparator();
	add(labels.sortUsageDesc, "usage", "desc");
	add(labels.sortUsageAsc, "usage", "asc");
	menu.addSeparator();
	add(labels.sortResetAsc, "reset", "asc");
	add(labels.sortResetDesc, "reset", "desc");
}

type MenuItemWithSubmenu = MenuItem & { setSubmenu(): Menu };

/** 原生“更多选项”中挂入真正的嵌套子菜单；不能从菜单动作回调再 show 一个顶层 Menu，
 *  否则原生界面会在父菜单尚未关闭时尝试打开第二张菜单，点击后无法正常渲染。 */
export function addSortSubmenu(
	menu: Menu,
	current: SortMode,
	title: string,
	labels: SortMenuLabels,
	onSelect: (key: SortKey, dir: SortDir) => void,
): void {
	menu.addItem((item) => {
		const sortItem = item
			.setTitle(title)
			.setIcon("arrow-up-narrow-wide")
			.setSection("nav") as MenuItemWithSubmenu;
		populateSortMenu(sortItem.setSubmenu(), current, labels, onSelect);
	});
}
