const { test, expect } = require("@playwright/test");

const portal = "Portal ciudadano y sede electrónica";
const assistant = "Asistente de IA para consultas internas";
const serviceDesk = "Plataforma SaaS de incidencias de TI";
const migration = "Migración web y accesibilidad";
const records = "Clasificación automática del archivo digital";
const culture = "Web de agenda cultural y reservas";
const reading = "Sistema de gestión de clubes de lectura";

const catalog = page => page.getByRole("table", { name: "Catálogo de demostración" });
const catalogRows = page => catalog(page).locator("tbody").getByRole("row");
const form = page => page.getByRole("form", { name: "Filtros de licitaciones" });
const navigation = page => page.getByRole("navigation", { name: "Navegación principal" });
const compareCheckbox = (page, title) => page.getByRole("checkbox", { name: "Comparar " + title, exact: true });
const compareTable = page => page.getByRole("table", { name: "Comparación de expedientes de demostración" });

test("busca por texto, organismo y expediente y combina filtros", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Datos de demostración", { exact: true })).toBeVisible();
  await expect(catalogRows(page)).toHaveCount(9);

  const search = page.getByRole("searchbox", { name: "Buscar", exact: true });
  for (const [query, expected] of [
    ["PORTAL electronica", portal],
    ["ribera digital", assistant],
    ["DEMO-2026-003", serviceDesk]
  ]) {
    await search.fill(query);
    await expect(catalogRows(page)).toHaveCount(1);
    await expect(catalogRows(page).first()).toContainText(expected);
  }

  await search.clear();
  await form(page).getByRole("combobox", { name: "Categoría" }).selectOption("ia");
  await form(page).getByRole("combobox", { name: "Presupuesto sin IVA" }).selectOption("high");
  await expect(catalogRows(page)).toHaveCount(1);
  await expect(catalogRows(page).first()).toContainText(records);

  await form(page).getByRole("combobox", { name: "Plazo" }).selectOption("soon");
  await expect(page.getByRole("heading", { name: "Sin resultados" })).toBeVisible();
  await expect(catalog(page)).toHaveCount(0);

  await page.locator("#explore-results").getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(catalogRows(page)).toHaveCount(9);
  await expect(search).toBeFocused();
});

test("aplica los límites del presupuesto sin IVA", async ({ page }) => {
  await page.route("**/data.js", async route => {
    const response = await route.fetch();
    const source = await response.text();
    const amounts = [24999.99, 25000, 49999.99, 50000, 69999.99, 70000];

    await route.fulfill({
      response,
      body: source + `
        tenders.push(...${JSON.stringify(amounts)}.map((budget, index) => ({
          ...tenders[0],
          budget,
          id: "TEST-PRESUPUESTO-" + index,
          title: "Caso límite " + budget
        })));
      `
    });
  });

  await page.goto("/");
  await page.getByRole("searchbox", { name: "Buscar", exact: true }).fill("caso limite");
  await expect(catalogRows(page)).toHaveCount(5);
  await expect(catalog(page).getByRole("button", { name: "Caso límite 70000", exact: true })).toHaveCount(0);

  const budget = form(page).getByRole("combobox", { name: "Presupuesto sin IVA" });
  for (const [range, expected] of [
    ["low", [24999.99]],
    ["middle", [25000, 49999.99]],
    ["high", [50000, 69999.99]]
  ]) {
    await budget.selectOption(range);
    await expect(catalogRows(page)).toHaveCount(expected.length);
    for (const amount of expected) {
      await expect(catalog(page).getByRole("button", { name: "Caso límite " + amount, exact: true })).toBeVisible();
    }
  }
});

test("filtra por plazo y ordena por cierre o presupuesto", async ({ page }) => {
  await page.goto("/");
  await expect(catalogRows(page).first()).toContainText(portal);
  await expect(catalogRows(page).last()).toContainText(reading);

  const urgent = page.getByRole("button", { name: "Cierran en 7 días 3" });
  await urgent.click();
  await expect(catalogRows(page)).toHaveCount(3);
  await urgent.click();
  await expect(catalogRows(page)).toHaveCount(9);

  const deadline = form(page).getByRole("combobox", { name: "Plazo" });
  await deadline.selectOption("closed");
  await expect(catalogRows(page)).toHaveCount(1);
  await expect(catalogRows(page).first()).toContainText(reading);
  await expect(catalogRows(page).first()).toContainText("Cerrada");
  await form(page).getByRole("button", { name: "Limpiar filtros" }).click();

  const sort = page.getByRole("combobox", { name: "Ordenar por" });
  await sort.selectOption("high");
  await expect(catalogRows(page).first()).toContainText(records);
  await sort.selectOption("low");
  await expect(catalogRows(page).first()).toContainText(culture);
});

test("abre la ficha con los cuatro bloques y devuelve el foco al cerrar", async ({ page }) => {
  await page.goto("/");
  const opener = catalog(page).getByRole("button", { name: portal, exact: true });
  await opener.click();

  const detail = page.getByRole("dialog", { name: portal });
  await expect(detail).toBeVisible();
  for (const name of ["Objeto", "Presupuesto y forma de pago", "Baremo de adjudicación", "Fecha de cierre"]) {
    await expect(detail.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(detail).toContainText("43.800 €");
  await expect(detail).toContainText("52.998 €");
  await expect(detail).toContainText("8 meses");
  await expect(detail).toContainText("30 % al aceptar el prototipo");
  await expect(detail).toContainText("45 pt");
  await expect(detail).toContainText("9 dic 2026 · 14:00 (hora peninsular)");

  await page.keyboard.press("Escape");
  await expect(detail).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test("compara hasta tres expedientes y muestra los datos pendientes", async ({ page }) => {
  await page.goto("/#comparar");
  const compareLink = navigation(page).getByRole("link", { name: /^Comparar/ });

  await expect(page.getByRole("heading", { name: "Selecciona expedientes para comparar" })).toBeVisible();
  await navigation(page).getByRole("link", { name: "Explorar", exact: true }).click();
  await compareCheckbox(page, portal).check();
  await compareLink.click();
  await expect(page.getByRole("heading", { name: "Selecciona un expediente más" })).toBeVisible();

  await navigation(page).getByRole("link", { name: "Explorar", exact: true }).click();
  await compareCheckbox(page, assistant).check();
  await compareCheckbox(page, migration).check();
  const fourth = compareCheckbox(page, serviceDesk);
  await fourth.click();
  await expect(fourth).not.toBeChecked();
  await expect(page.getByText(/Puedes comparar hasta 3 expedientes/)).toBeVisible();

  await compareLink.click();
  const table = compareTable(page);
  await expect(table.getByRole("columnheader")).toHaveCount(4);
  for (const label of ["Objeto", "Presupuesto", "Pago y duración", "Baremo", "Fecha de cierre"]) {
    await expect(table.getByRole("rowheader", { name: label, exact: true })).toBeVisible();
  }
  await expect(table).toContainText("43.800 € sin IVA");
  await expect(table).toContainText("30 % al aceptar el prototipo");
  await expect(table).toContainText("Baremo pendiente de confirmar");
  await expect(table).toContainText("23:59 (hora peninsular)");

  await table.getByRole("button", { name: "Quitar " + migration + " del comparador" }).click();
  await expect(table.getByRole("columnheader")).toHaveCount(3);
  await page.getByRole("button", { name: "Vaciar comparador" }).click();
  await expect(page.getByRole("heading", { name: "Selecciona expedientes para comparar" })).toBeVisible();
});

test("conserva las guardadas tras recargar y permite retirarlas", async ({ page }) => {
  await page.goto("/");
  await catalog(page).getByRole("button", { name: portal, exact: true }).click();

  const detail = page.getByRole("dialog", { name: portal });
  await detail.getByRole("button", { name: "Guardar " + portal, exact: true }).click();
  await detail.getByRole("button", { name: "Cerrar ficha" }).click();

  await navigation(page).getByRole("link", { name: /^Guardadas/ }).click();
  const saved = page.getByRole("table", { name: "Licitaciones guardadas" });
  await expect(saved).toContainText(portal);
  await page.reload();
  await expect(saved).toContainText(portal);

  await saved.getByRole("button", { name: "Quitar de guardadas " + portal }).click();
  await expect(page.getByRole("heading", { name: "Tu selección está vacía" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tu selección está vacía" })).toBeVisible();
});

test("informa del fallo cuando el navegador bloquea el guardado", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException("Almacenamiento bloqueado en la prueba", "SecurityError");
    };
  });

  await page.goto("/");
  const save = catalog(page).getByRole("button", { name: "Guardar " + portal, exact: true });
  await save.click();
  await expect(page.getByText(/ha bloqueado el almacenamiento local/)).toBeVisible();
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await navigation(page).getByRole("link", { name: /^Guardadas/ }).click();
  await expect(page.getByRole("heading", { name: "Tu selección está vacía" })).toBeVisible();
});

test.describe("móvil", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("filtra y compara con desplazamiento dentro de la tabla", async ({ page }) => {
    await page.goto("/");
    const deadline = form(page).getByRole("combobox", { name: "Plazo" });
    await deadline.selectOption("closed");
    await expect(catalogRows(page)).toHaveCount(1);
    await deadline.selectOption("");

    await compareCheckbox(page, portal).check();
    await compareCheckbox(page, assistant).check();
    await navigation(page).getByRole("link", { name: /^Comparar/ }).click();

    const scroller = page.getByRole("region", { name: "Tabla comparativa desplazable" });
    await expect(scroller).toBeVisible();
    await expect(compareTable(page).getByRole("columnheader")).toHaveCount(3);
    const widths = await scroller.evaluate(element => ({
      content: element.scrollWidth,
      container: element.clientWidth,
      page: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth
    }));
    expect(widths.content).toBeGreaterThan(widths.container);
    expect(widths.page).toBe(widths.viewport);
    await scroller.press("ArrowRight");
    await expect.poll(() => scroller.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  });
});
