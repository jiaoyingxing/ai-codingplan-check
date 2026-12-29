import { describe, expect, it } from "vitest";
import type { Menu } from "obsidian";
import {
	addSortSubmenu,
	QUOTA_VIEW_ACTION_ORDER,
	usesHostNativeViewActions,
} from "../src/view-actions";

type FakeMenuItem = {
	title?: string;
	icon?: string;
	checked?: boolean;
	section?: string;
	click?: (evt?: unknown) => unknown;
	submenu?: FakeMenu;
	setTitle(value: string): FakeMenuItem;
	setIcon(value: string): FakeMenuItem;
	setChecked(value: boolean): FakeMenuItem;
	setSection(value: string): FakeMenuItem;
	onClick(callback: (evt?: unknown) => unknown): FakeMenuItem;
	setSubmenu(): FakeMenu;
};

class FakeMenu {
	items: Array<FakeMenuItem | "separator"> = [];

	addItem(build: (item: FakeMenuItem) => unknown): this {
		const item: FakeMenuItem = {
			setTitle(value) {
				item.title = value;
				return item;
			},
			setIcon(value) {
				item.icon = value;
				return item;
			},
			setChecked(value) {
				item.checked = value;
				return item;
			},
			setSection(value) {
				item.section = value;
				return item;
			},
			onClick(callback) {
				item.click = callback;
				return item;
			},
			setSubmenu() {
				item.submenu = new FakeMenu();
				return item.submenu;
			},
		};
		build(item);
		this.items.push(item);
		return this;
	}

	addSeparator(): this {
		this.items.push("separator");
		return this;
	}
}

const LABELS = {
	sortProviderAsc: "套餐 (A-Z)",
	sortProviderDesc: "套餐 (Z-A)",
	sortUsageDesc: "用量 (从多到少)",
	sortUsageAsc: "用量 (从少到多)",
	sortResetAsc: "重置时间 (从近到远)",
	sortResetDesc: "重置时间 (从远到近)",
};

describe("原生手机视图动作分流", () => {
	it("仅手机且宿主报告原生 chrome 正在显示时使用 native 动作", () => {
		expect(usesHostNativeViewActions({ nativeChrome: { isShown: () => true } }, true)).toBe(true);
		expect(usesHostNativeViewActions({ nativeChrome: { isShown: () => false } }, true)).toBe(false);
		expect(usesHostNativeViewActions({ nativeChrome: { isShown: () => true } }, false)).toBe(false);
		expect(usesHostNativeViewActions({}, true)).toBe(false);
		expect(usesHostNativeViewActions(undefined, true)).toBe(false);
	});

	it("原生手机与旧工具行共用同一组动作顺序", () => {
		expect(QUOTA_VIEW_ACTION_ORDER).toEqual(["refresh", "settings", "sort", "collapse"]);
	});

	it("原生更多选项里的排序是同一个 Menu 内的子菜单，而不是第二个顶层菜单", () => {
		const menu = new FakeMenu();
		const selected: Array<[string, string]> = [];
		addSortSubmenu(
			menu as unknown as Menu,
			{ key: "usage", dir: "desc" },
			"排序",
			LABELS,
			(key, dir) => selected.push([key, dir]),
		);

		expect(menu.items).toHaveLength(1);
		const sort = menu.items[0] as FakeMenuItem;
		expect(sort.title).toBe("排序");
		expect(sort.icon).toBe("arrow-up-narrow-wide");
		expect(sort.section).toBe("nav");
		expect(sort.click).toBeUndefined();
		expect(sort.submenu).toBeInstanceOf(FakeMenu);

		const submenu = sort.submenu!;
		expect(submenu.items.filter((item) => item === "separator")).toHaveLength(2);
		expect(submenu.items.filter((item) => item !== "separator").map((item) => item.title)).toEqual([
			LABELS.sortProviderAsc,
			LABELS.sortProviderDesc,
			LABELS.sortUsageDesc,
			LABELS.sortUsageAsc,
			LABELS.sortResetAsc,
			LABELS.sortResetDesc,
		]);
		expect(submenu.items.filter((item) => item !== "separator" && item.checked === true).map((item) => item.title))
			.toEqual([LABELS.sortUsageDesc]);

		(submenu.items.find((item) => item !== "separator" && item.title === LABELS.sortUsageAsc) as FakeMenuItem)
			.click?.();
		expect(selected).toEqual([["usage", "asc"]]);
	});
});
