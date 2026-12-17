import { defineConfig } from 'fumadocs-mdx/config'

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      // The default GitHub themes give code comments too little contrast.
      themes: {
        light: 'github-light-high-contrast',
        dark: 'github-dark-high-contrast',
      },
    },
  },
})
