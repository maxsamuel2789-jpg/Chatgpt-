"""End-to-end smoke tests for Business World (requires a running Vite server)."""
from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)

        try:
            page.goto("http://127.0.0.1:5173", wait_until="domcontentloaded")
            page.wait_for_function("window.bw && document.querySelector('#menu')", timeout=90000)
            assert page.locator("#menu").is_visible(), "Main menu did not open"

            # Settings regression: graphics quality must not overwrite draw distance.
            page.locator('[data-a="set"]').click()
            page.locator('[data-k="quality"]').select_option("3")
            settings = page.evaluate("JSON.parse(localStorage.getItem('bw-cfg'))")
            assert settings["quality"] == 3, "Graphics quality was not saved"
            assert settings["view"] == 420, "Graphics quality incorrectly changed draw distance"
            page.locator('[data-a="home"]').click()

            # Character and company are two genuinely separate screens.
            page.locator('[data-a="new"]').click()
            assert page.get_by_text("Dein Charakter", exact=True).is_visible()
            page.locator("#player-name").fill("Alex")
            page.locator('[data-a="next"]').click()
            assert page.get_by_text("Dein Unternehmen", exact=True).is_visible()
            page.locator("#company-name").fill("Sonnenmarkt")
            page.locator('[data-a="create"]').click()
            page.wait_for_function("document.querySelector('#menu').hidden")
            assert page.evaluate("bw.state.money") == 5000, "New game did not initialize the new starting balance"

            # New management panel opens and closes without a fake action.
            page.keyboard.press("KeyB")
            assert page.locator("#business-panel").is_visible(), "Business management panel did not open"
            assert "Unternehmenszentrale" in page.locator("#business-panel").inner_text()
            page.keyboard.press("Escape")
            assert page.locator("#business-panel").is_hidden(), "Business management panel did not close"

            # Movement smoke test.
            start = page.evaluate("bw.pos()")
            page.keyboard.down("KeyW")
            page.wait_for_timeout(1200)
            page.keyboard.up("KeyW")
            moved = page.evaluate("bw.pos()")
            assert abs(start["z"] - moved["z"]) > 0.5, "Player did not move with W"

            # Ordering, delivery, carrying and shelving a real stock box.
            page.evaluate("bw.teleport(594, 4)")
            page.keyboard.press("KeyE")
            page.locator("#shop").wait_for(state="visible")
            page.locator('[data-b="1"]').click()
            ordered = page.evaluate("({money:bw.state.money,orders:bw.state.orders.length})")
            assert ordered["orders"] == 1 and ordered["money"] == 4992.5, "Order did not charge the correct wholesale cost"
            page.keyboard.press("KeyE")
            page.wait_for_timeout(13000)
            assert page.evaluate("bw.state.boxes[1]") == 1, "Delivery did not arrive as a physical stock box"
            page.evaluate("bw.teleport(598.5, -5.8)")
            page.keyboard.press("KeyE")
            page.evaluate("bw.teleport(598.5, -2)")
            page.keyboard.press("KeyE")
            assert page.evaluate("bw.state.items[1].stock") == 5, "Carried box was not shelved"

            # Café dialogue: name greeting, menu selection, exact payment and insufficient-funds guard.
            page.evaluate("bw.teleport(-14, -6)")
            before_cafe = page.evaluate("bw.profile.personalBalance")
            page.keyboard.press("KeyE")
            assert page.locator("#dialogue").is_visible(), "Café dialogue did not open"
            assert "Alex" in page.locator("#dialogue .dialogue-text").inner_text(), "Player name was not used in the greeting"
            page.locator("#dialogue .dialogue-choice").filter(has_text="Ich würde gern etwas bestellen").click()
            page.locator("#dialogue .dialogue-choice").filter(has_text="Latte Macchiato").click()
            page.locator("#dialogue .dialogue-choice").filter(has_text="2,00 € bezahlen").click()
            after_cafe = page.evaluate("bw.profile.personalBalance")
            assert round(before_cafe - after_cafe, 2) == 2.00, "Café purchase did not deduct exactly 2.00 €"
            assert "Latte Macchiato" in page.locator("#dialogue .dialogue-text").inner_text(), "Café purchase confirmation missing"
            page.keyboard.press("KeyX")
            assert page.locator("#dialogue").is_hidden(), "X did not close the café dialogue"

            page.evaluate("bw.profile.personalBalance = 0; bw.state.money = 0")
            page.keyboard.press("KeyE")
            page.locator("#dialogue .dialogue-choice").filter(has_text="Ich würde gern etwas bestellen").click()
            page.locator("#dialogue .dialogue-choice").filter(has_text="Latte Macchiato").click()
            page.locator("#dialogue .dialogue-choice").filter(has_text="2,00 € bezahlen").click()
            assert "reicht dein aktuelles Guthaben" in page.locator("#dialogue .dialogue-text").inner_text(), "Insufficient-funds dialogue missing"
            assert page.evaluate("bw.profile.personalBalance") == 0, "Failed café purchase changed the balance"
            page.keyboard.press("Escape")

            # Responsive menu layout check at a narrow viewport.
            page.keyboard.press("KeyM")
            page.set_viewport_size({"width": 390, "height": 844})
            assert page.locator("#menu").is_visible(), "Menu did not reopen"
            menu_width = page.locator("#menu").evaluate("node => node.getBoundingClientRect().width")
            assert menu_width <= 390, "Menu exceeds the mobile viewport"

            assert not errors, "Browser errors detected: " + " | ".join(errors[:10])
            page.screenshot(path="business-world-smoke-test.png", full_page=True)
            print("PASS: menu, separate character/company flow, settings persistence, business panel, movement, ordering, delivery, carrying, shelving, café dialogue/payment and narrow layout")
            print("PASS: no browser console/page errors")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
