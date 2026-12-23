<script lang="ts">
  /** The shell of the examples app: a list of examples on the left, the selected one on the right. The route is the URL hash. */
  import { examples } from './examples';

  const readSlug = (): string => window.location.hash.replace(/^#\/?/, '') || examples[0].slug;

  let slug = $state(readSlug());
  const current = $derived(examples.find((example) => example.slug === slug) ?? examples[0]);
  const Current = $derived(current.component);
</script>

<svelte:window onhashchange={() => (slug = readSlug())} />

<div class="app">
  <nav aria-label="Examples">
    <h1>Svelte examples</h1>
    {#each examples as example (example.slug)}
      <a href={`#/${example.slug}`} aria-current={example.slug === current.slug ? 'page' : undefined}>{example.title}</a>
    {/each}
  </nav>
  <main>
    <h2>{current.title}</h2>
    {#key current.slug}
      <Current />
    {/key}
  </main>
</div>
