# Music

This folder no longer holds the songs. All ten tracks live in the private
`music` bucket under `library/`, signed on load for the signed-in member (see
`useTracks`), because the full library is 94 MB and one Sites deploy carries
far less. The cover art stays in `public/assets/covers/`.

To add a song:

1. Upload the audio to the `music` bucket at `library/<id>.m4a`.
2. Add a matching `id` to `src/data/playlist.ts`; `held()` builds the path.
3. Add its cover at `public/assets/covers/<id>.jpg`.

Only use music you have the right to use.
