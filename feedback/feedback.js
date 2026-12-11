(function () {
    const ENDPOINT = "https://zealous-forest-0050eee03.5.azurestaticapps.net/api/feedback";
    const form = document.getElementById("feedback-form");
    const msg = document.getElementById("feedback-msg");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = form.text.value.trim();
        if (!text) return;
        const button = form.querySelector("button");
        button.disabled = true;
        msg.textContent = "Sender ...";
        try {
            // text/plain keeps this a simple cross-origin request without preflight.
            const resp = await fetch(ENDPOINT, {
                method: "POST",
                headers: { "Content-Type": "text/plain" },
                body: JSON.stringify({ text }),
            });
            if (!resp.ok) throw new Error(String(resp.status));
            form.reset();
            msg.textContent = "Takk! Tilbakemeldingen er sendt.";
        } catch (err) {
            msg.textContent = "Fikk ikke sendt. Prøv igjen om litt.";
        } finally {
            button.disabled = false;
        }
    });
})();
