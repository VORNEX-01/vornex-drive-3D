import 'dotenv/config'
import restart from 'vite-plugin-restart'
import wasm from 'vite-plugin-wasm'

export default {
    root: 'sources/',
    envDir: '../',
    publicDir: '../static/',
    base: './',

    server:
    {
        host: true,
        open: true
    },

    build:
    {
        outDir: '../dist',
        emptyOutDir: true,
        sourcemap: false,
        rolldownOptions:
        {
            output:
            {
                codeSplitting:
                {
                    groups:
                    [
                        {
                            name: 'three-vendor',
                            test: /node_modules[\\/]three[\\/]/,
                            priority: 30
                        },
                        {
                            name: 'rapier-vendor',
                            test: /node_modules[\\/]@dimforge[\\/]rapier3d[\\/]/,
                            priority: 25
                        },
                        {
                            name: 'animation-vendor',
                            test: /node_modules[\\/]gsap[\\/]/,
                            priority: 20
                        },
                        {
                            name: 'vendor',
                            test: /node_modules[\\/]/,
                            priority: 10
                        }
                    ]
                }
            }
        }
    },

    plugins:
    [
        wasm(),
        restart({ restart: [ '../static/**' ] })
    ]
}
