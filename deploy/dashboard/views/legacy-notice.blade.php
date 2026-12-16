@if (($isAdmin || $authRole === 'Admin') && (request()->routeIs('admin.works*') || request()->routeIs('admin.services*') || request()->routeIs('admin.blogs*') || request()->routeIs('admin.industries*') || request()->routeIs('admin.seo-settings*')))
<div class="huxen-legacy-notice" role="note">
    <span>These are older CMS records. Changes here do not automatically publish to the current website.</span>
    <a href="{{ route('admin.website.index', request()->routeIs('admin.works*') ? ['section' => 'works'] : (request()->routeIs('admin.services*') ? ['section' => 'services'] : [])) }}">Edit live website pages →</a>
</div>
@endif
