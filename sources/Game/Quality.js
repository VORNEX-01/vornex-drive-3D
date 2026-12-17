import { Events } from './Events.js'
import { Game } from './Game.js'

export class Quality
{
    constructor()
    {
        this.game = Game.getInstance()
        this.events = new Events()

        this.isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
            || window.matchMedia?.('(pointer: coarse)').matches === true
        this.isFirefox = /Firefox\//i.test(navigator.userAgent)
        this.isLowMemory = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4
        this.isConstrained = this.isMobile || this.isFirefox || this.isLowMemory

        // 0 = high, 1 = balanced, 2 = low-power
        this.level = this.isFirefox ? 2 : 1
        this.baseLevel = this.level
        this.monitoringStarted = false
        this.frameCounter = 0
        this.lastChangeAt = 0

        if(this.game.debug.active)
        {
            const debugPanel = this.game.debug.panel.addFolder({
                title: 'Quality',
                expanded: false,
            })

            this.game.debug.addButtons(
                debugPanel,
                {
                    high: () => this.changeLevel(0),
                    balanced: () => this.changeLevel(1),
                    low: () => this.changeLevel(2),
                },
                'change'
            )
        }
    }

    changeLevel(level = 0)
    {
        const nextLevel = Math.max(0, Math.min(2, Math.round(level)))

        if(nextLevel === this.level)
            return

        this.level = nextLevel
        this.events.trigger('change', [ this.level ])

        if(this.game.viewport)
        {
            this.game.viewport.measure()
            this.game.viewport.events.trigger('change')
        }
    }

    startMonitoring()
    {
        if(this.monitoringStarted || !this.game.ticker)
            return

        this.monitoringStarted = true

        this.game.ticker.events.on('tick', () =>
        {
            this.frameCounter++

            if(this.frameCounter % 30 !== 0)
                return

            const averageFrameTime = this.game.ticker.rawDeltaAverage
            if(!averageFrameTime || !Number.isFinite(averageFrameTime))
                return

            const fps = 1 / averageFrameTime
            const now = this.game.ticker.elapsed

            if(now - this.lastChangeAt < 2)
                return

            if(fps < 50 && this.level < 2)
            {
                this.changeLevel(this.level + 1)
                this.lastChangeAt = now
            }
            else if(fps > 58 && this.level > this.baseLevel)
            {
                this.changeLevel(this.level - 1)
                this.lastChangeAt = now
            }
        }, 997)
    }
}
