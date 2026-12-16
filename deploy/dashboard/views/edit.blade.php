@extends('admin.layout')
@section('title', 'Edit website page')
@section('heading', 'Edit website page')
@section('content')
@include('admin.website.mobile')
<style>
.site-editor-intro{color:#475569;line-height:1.55}.site-editor-bar{display:flex;gap:1rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem}.site-editor-search,.site-editor-text,.site-editor-source,.site-editor-password{width:100%;padding:.7rem;border:1px solid #cbd5e1;border-radius:.45rem;font:inherit}.site-editor-search{margin-bottom:1rem;max-width:40rem}.site-editor-field{padding:.8rem 0;border-top:1px solid #e2e8f0}.site-editor-field label{display:block;font-size:.8rem;font-weight:600;color:#475569;margin-bottom:.35rem}.site-editor-text{min-height:4.5rem;resize:vertical}.site-editor-source{font:13px/1.5 ui-monospace,monospace;min-height:32rem;resize:vertical}.site-editor-password{max-width:25rem}.site-editor-actions{display:flex;align-items:center;gap:1rem;margin:1.2rem 0}.site-editor-actions a{color:#174ea6}.site-editor-details{margin-top:1.5rem}.site-editor-details summary{cursor:pointer;font-weight:600;color:#174ea6}
</style>
@if (session('success')) <div class="alert alert-success">{{ session('success') }}</div> @endif
@if ($errors->any()) <div class="alert alert-error" role="alert">{{ $errors->first() }}</div> @endif
<div class="site-editor-bar"><a href="{{ route('admin.website.index') }}">← All pages</a><strong>/{{ str_replace('index.html', '', $path) }}</strong><a href="https://www.huxentech.com/{{ str_replace('index.html', '', $path) }}" target="_blank" rel="noopener noreferrer">View live page ↗</a></div>
<div class="card">
    <h2>Page text</h2>
    <p class="site-editor-intro">Edit text without changing the page’s surrounding markup. Publishing affects this language only.</p>
    <label for="site-text-search">Find text</label>
    <input class="site-editor-search" id="site-text-search" type="search" placeholder="Search the text on this page">
    <form method="post" action="{{ route('admin.website.update') }}" id="site-text-form">
        @csrf
        <input type="hidden" name="path" value="{{ $path }}"><input type="hidden" name="version" value="{{ $page['version'] }}"><input type="hidden" name="mode" value="text">
        @foreach ($fields as $index => $field)
            <div class="site-editor-field"><label for="text-{{ $index }}">Text {{ $index + 1 }}</label><textarea class="site-editor-text" id="text-{{ $index }}" data-original="{{ base64_encode($field['text']) }}" name="fields[{{ $index }}]">{{ old('fields.' . $index, $field['text']) }}</textarea></div>
        @endforeach
        <div class="site-editor-actions"><button class="btn btn-primary" type="submit">Publish text changes</button></div>
    </form>
</div>
<div class="card">
    <details class="site-editor-details"><summary>SEO and structured data</summary>
        <p class="site-editor-intro">These settings apply only to this page and language. Structured data must be valid JSON.</p>
        <form method="post" action="{{ route('admin.website.update') }}">
            @csrf
            <input type="hidden" name="path" value="{{ $path }}"><input type="hidden" name="version" value="{{ $page['version'] }}"><input type="hidden" name="mode" value="seo">
            @foreach (['title' => 'Page title', 'description' => 'Meta description', 'robots' => 'Robots directives', 'canonical' => 'Canonical URL', 'og_title' => 'Social sharing title', 'og_description' => 'Social sharing description', 'og_image' => 'Social sharing image URL'] as $key => $label)
                <div class="site-editor-field"><label for="seo-{{ $key }}">{{ $label }}</label><textarea class="site-editor-text" id="seo-{{ $key }}" name="seo[{{ $key }}]">{{ old('seo.' . $key, $seo[$key]) }}</textarea></div>
            @endforeach
            @foreach ($seo['schema'] as $index => $schema)
                <div class="site-editor-field"><label for="seo-schema-{{ $index }}">Structured data {{ $index + 1 }}</label><textarea class="site-editor-source" id="seo-schema-{{ $index }}" name="seo[schema][{{ $index }}]" spellcheck="false">{{ old('seo.schema.' . $index, $schema) }}</textarea></div>
            @endforeach
            @php($newSchemaIndex = count($seo['schema']))
            <div class="site-editor-field"><label for="seo-schema-new">Add structured data</label><textarea class="site-editor-text" id="seo-schema-new" name="seo[schema][{{ $newSchemaIndex }}]" spellcheck="false">{{ old('seo.schema.' . $newSchemaIndex, '') }}</textarea></div>
            <div class="site-editor-actions"><button class="btn btn-primary" type="submit">Publish SEO changes</button></div>
        </form>
    </details>
</div>
<div class="card">
    <details class="site-editor-details"><summary>Advanced: HTML, SEO and scripts</summary>
        <p class="site-editor-intro">Edit the complete page source. This can change the layout, metadata, structured data and scripts. Confirm your password to publish.</p>
        <form method="post" action="{{ route('admin.website.update') }}">
            @csrf
            <input type="hidden" name="path" value="{{ $path }}"><input type="hidden" name="version" value="{{ $page['version'] }}"><input type="hidden" name="mode" value="source">
            <label for="site-source">Page source</label><textarea class="site-editor-source" id="site-source" name="html" spellcheck="false">{{ old('html', $page['html']) }}</textarea>
            <p><label for="site-password">Your password</label><br><input class="site-editor-password" id="site-password" type="password" name="password" autocomplete="current-password" required></p>
            <button class="btn btn-primary" type="submit">Publish source</button>
        </form>
    </details>
</div>
<div class="card">
    <h2>Previous versions</h2>
    @if (count($history) === 0)
        <p class="site-editor-intro">No changes have been published through this editor yet.</p>
    @else
        <p class="site-editor-intro">Times are UTC. Restoring a version also backs up the current page.</p>
        @foreach ($history as $revision)
            <form method="post" action="{{ route('admin.website.restore') }}" class="site-editor-actions">
                @csrf
                <input type="hidden" name="path" value="{{ $path }}"><input type="hidden" name="version" value="{{ $page['version'] }}"><input type="hidden" name="revision" value="{{ $revision }}">
                <span>{{ substr($revision, 0, 4) }}-{{ substr($revision, 4, 2) }}-{{ substr($revision, 6, 2) }} {{ substr($revision, 8, 2) }}:{{ substr($revision, 10, 2) }}:{{ substr($revision, 12, 2) }}</span>
                <button class="btn" type="submit">Restore</button>
            </form>
        @endforeach
    @endif
</div>
<script>
document.getElementById('site-text-search').addEventListener('input',function(){const q=this.value.toLowerCase();document.querySelectorAll('.site-editor-field').forEach(row=>row.hidden=!row.querySelector('textarea').value.toLowerCase().includes(q));});
document.getElementById('site-text-form').addEventListener('submit',function(){const decoder=new TextDecoder();this.querySelectorAll('textarea').forEach(field=>{const original=decoder.decode(Uint8Array.from(atob(field.dataset.original),c=>c.charCodeAt(0)));if(field.value===original)field.disabled=true;});});
</script>
@endsection
