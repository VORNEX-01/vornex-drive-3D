import { Game } from './Game.js'
import { Inputs } from './Inputs/Inputs.js'

export class ControlHint
{
    constructor()
    {
        this.game = Game.getInstance()
        this.timer = null
        this.hideTimer = null
        this.hasStarted = false

        this.element = document.createElement('div')
        this.element.className = 'vornex-control-hint'
        this.element.setAttribute('aria-live', 'polite')
        this.element.setAttribute('aria-hidden', 'true')
        this.game.domElement.appendChild(this.element)

        this.updateMode = this.updateMode.bind(this)
        this.game.inputs.events.on('modeChange', this.updateMode)

        this.game.physicalVehicle.events.on('start', () => this.hide())
        this.game.physicalVehicle.events.on('stop', () =>
        {
            clearTimeout(this.timer)
            clearTimeout(this.hideTimer)
            this.timer = setTimeout(() => this.show(), 3000)
        })

        this.updateMode(this.game.inputs.mode)
        this.timer = setTimeout(() => this.show(), 900)
        this.hideTimer = setTimeout(() => this.hide(), 10500)
    }

    updateMode(mode = this.game.inputs.mode)
    {
        const touch = mode === Inputs.MODE_TOUCH
        this.element.classList.toggle('is-touch', touch)
        this.element.innerHTML = touch
            ? '<span class="vornex-hint-icon vornex-hint-hand" aria-hidden="true">↔</span><span class="vornex-hint-copy"><strong>DRAG TO DRIVE</strong><small>Touch and drag to steer</small></span>'
            : '<span class="vornex-hint-icon vornex-hint-arrows" aria-hidden="true"><i>↑</i><i>←</i><i>↓</i><i>→</i></span><span class="vornex-hint-copy"><strong>ARROW KEYS</strong><small>Use the arrows to drive</small></span>'
    }

    show()
    {
        if(!this.element || this.game.inputs.mode === Inputs.MODE_GAMEPAD)
            return

        this.updateMode()
        this.element.classList.add('is-visible')
        this.element.setAttribute('aria-hidden', 'false')
        clearTimeout(this.hideTimer)
        this.hideTimer = setTimeout(() => this.hide(), 6500)
    }

    hide()
    {
        if(!this.element)
            return

        this.element.classList.remove('is-visible')
        this.element.setAttribute('aria-hidden', 'true')
        clearTimeout(this.timer)
    }

    destroy()
    {
        clearTimeout(this.timer)
        clearTimeout(this.hideTimer)
        this.game.inputs.events.off('modeChange', this.updateMode)
        this.element?.remove()
    }
}
