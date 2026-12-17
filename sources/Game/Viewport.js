import { Events } from './Events.js'

export class Viewport
{
    constructor(domElement, quality)
    {
        this.domElement = domElement
        this.quality = quality

        this.events = new Events()

        this.measure()
        this.setResize()
    }

    measure()
    {
        const bounding = this.domElement.getBoundingClientRect()

        this.width = Math.max(1, bounding.width)
        this.height = Math.max(1, bounding.height)
        this.ratio = this.width / this.height

        this.pixelRatioPure = window.devicePixelRatio || 1

        const compact = this.width < 720 || this.height < 520
        const qualityCaps = [
            1.75,
            compact ? 1.15 : 1.35,
            1.0
        ]

        this.pixelRatioMax = qualityCaps[this.quality?.level ?? 0] || 1
        this.pixelRatio = Math.min(this.pixelRatioPure, this.pixelRatioMax)
    }

    setResize()
    {
        const throttleDuration = 400
        let throttleTimeout = null

        addEventListener('resize', () =>
        {
            this.measure()
            this.events.trigger('change')

            if(throttleTimeout)
                clearTimeout(throttleTimeout)

            throttleTimeout = setTimeout(() =>
            {
                throttleTimeout = null
                this.events.trigger('throttleChange')
            }, throttleDuration)
        }, { passive: true })
    }
}
