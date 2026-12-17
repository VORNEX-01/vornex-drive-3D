const shareButton = document.querySelector('.js-share')
const shareStatus = document.querySelector('.js-share-status')

shareButton?.addEventListener('click', async () =>
{
    const shareData = {
        title: 'VORNEX - Digital Playground',
        text: 'Explore an interactive world of creative engineering and immersive web experiences.',
        url: window.location.href
    }

    try
    {
        if(navigator.share)
        {
            await navigator.share(shareData)
            if(shareStatus)
                shareStatus.textContent = 'Thanks for sharing.'
        }
        else if(navigator.clipboard?.writeText)
        {
            await navigator.clipboard.writeText(shareData.url)
            if(shareStatus)
                shareStatus.textContent = 'Link copied to clipboard.'
        }
        else if(shareStatus)
        {
            shareStatus.textContent = 'Copy the page URL from your browser to share it.'
        }
    }
    catch(error)
    {
        if(error.name !== 'AbortError' && shareStatus)
            shareStatus.textContent = 'Sharing is unavailable in this browser.'
    }
})

const bootExperience = async () =>
{
    try
    {
        if(import.meta.env.VITE_LOG)
        {
            const { default: consoleLog } = await import('./data/consoleLog.js')
            console.log(...consoleLog)
        }

        await import('./threejs-override.js')

        const { Game } = await import('./Game/Game.js')
        const game = new Game()

        if(import.meta.env.DEV || import.meta.env.VITE_GAME_PUBLIC)
            window.game = game
    }
    catch(error)
    {
        console.error('[VORNEX] The experience could not be initialized.', error)
        const status = document.querySelector('.js-share-status')
        if(status)
            status.textContent = 'The 3D experience could not start in this browser. Please reload or try a WebGL2-capable browser.'
    }
}

if('requestIdleCallback' in window)
    window.requestIdleCallback(bootExperience, { timeout: 1400 })
else
    window.setTimeout(bootExperience, 0)
