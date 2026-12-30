// Unter Windows kein schwarzes Konsolenfenster
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
fn main() {
    glutwerk_launcher_lib::los()
}
