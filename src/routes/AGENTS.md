- Home-screen installation uses only a manifest, local icons and shared head metadata; no service worker or offline app-shell cache, to keep previews and published navigation fresh.- Public landing reads published plans only via anon-callable public_pricing(); prices are never hardcoded.

- Nested playlists: copied items tagged block_playlist_id, shown as one locked block; manifest unchanged.
- Public WhatsApp contact uses the single number in src/lib/contact.ts; the button stays hidden while it is empty, so no placeholder number is ever shown.
