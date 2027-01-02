fn main() {
    // Nur diese Befehle gibt es. Welches Fenster welche benutzen darf, steht in capabilities/.
    let befehle = &[
        "start", "stand", "installieren", "abbrechen", "verwerfen", "entfernen", "reparieren", "zurueck", "spielen", "spiel_beenden", "einstellungen_setzen", "fenster", "link_oeffnen", "ordner_oeffnen", "netz_leeren", "spiel_vollbild", "selbst_laden", "selbst_starten",
    ];
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(befehle))).expect("Tauri-Build");
}
