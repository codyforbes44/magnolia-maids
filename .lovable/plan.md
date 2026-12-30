# Enable Miya’s new Simli face

## Requested result
Replace Miya’s existing Simli face with `d7438e63-275e-4cea-aafa-3d1b05d976e8` and re-enable live video, as Cody authorized. Keep voice fallback if video cannot connect.

## Changes
1. Update the existing `SIMLI_FACE_ID` setting to the supplied ID. Keep the Simli API key unchanged.
2. Turn on the existing live-video switch so “Talk to Miya” can start the new avatar.
3. Preserve Miya’s voice, knowledge, tools, static portrait, typed chat, invitation wording, session limits and all unrelated content and prices.

## Verification
- Check that Simli accepts the new face when issuing a session.
- Run the avatar-related tests and check for build errors.
- In the preview, start “Talk to Miya,” confirm video frames appear, and check End and typed chat. Exercise voice fallback if video fails.
- Ask Cody to confirm audible voice/lip synchronization, which a silent test browser cannot verify.
- Leave publishing to Cody; no automatic publication.

## Technical details
The current token route reads `SIMLI_FACE_ID` from the server environment. `LIVE_AVATAR_ENABLED` is currently false and gates both the widget and token route. Use these existing controls rather than replacing the avatar integration. Keep ElevenLabs as the source of speech, knowledge and tools, with Simli providing the lip-synced face.