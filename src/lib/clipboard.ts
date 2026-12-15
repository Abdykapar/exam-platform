/** Copies text; false when the browser refused (then show it for copying by hand). */
export async function copyText(text: string) {
  try {
    // Only available on HTTPS or localhost
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Plain HTTP: fall back to the legacy copy command
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
