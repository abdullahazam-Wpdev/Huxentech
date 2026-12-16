@extends('admin.layout')
@section('title', 'Website overview')
@section('heading', 'Website overview')
@section('content')
@include('admin.website.mobile')
<style>
.site-overview{max-width:1300px}.site-overview-intro{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1.4rem}.site-overview-intro p,.site-overview-copy{color:#475569;line-height:1.55;margin:.35rem 0}.site-overview-button{display:inline-flex;align-items:center;background:#0f172a;color:#fff;text-decoration:none;padding:.7rem 1rem;border-radius:.4rem;font-size:.875rem;font-weight:600}.site-overview-button:hover{background:#1e293b}.site-overview-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(17rem,1fr);gap:1rem}.site-overview-number{font-size:2.6rem;font-weight:700;letter-spacing:-.03em;margin:.7rem 0 0}.site-chart{display:flex;align-items:end;gap:.4rem;height:9rem;border-bottom:1px solid #cbd5e1;margin-top:1.4rem}.site-chart-col{display:flex;align-items:end;flex:1;min-width:0;height:100%}.site-chart-bar{background:#256a8c;width:100%;min-height:0;border-radius:.2rem .2rem 0 0}.site-chart-caption{display:flex;justify-content:space-between;color:#475569;font-size:.8rem;margin-top:.5rem}.site-overview-table{width:100%;border-collapse:collapse;text-align:left}.site-overview-table td,.site-overview-table th{border-bottom:1px solid #e2e8f0;padding:.85rem .5rem}.site-overview-table td{color:#334155}.site-overview-table th{font-size:.8rem;color:#475569}.site-overview-link{display:block;text-decoration:none;color:#0f172a;border-bottom:1px solid #e2e8f0;padding:1rem 0;font-weight:600}.site-overview-link span{display:block;color:#475569;font-weight:400;font-size:.85rem;margin-top:.3rem}.site-overview-link:hover{color:#0369a1}.site-overview-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:1rem}.site-overview-tag{font-size:.8rem;color:#475569}.site-overview a:focus-visible{outline:2px solid #0284c7;outline-offset:3px}@media(max-width:800px){.site-overview-grid{grid-template-columns:1fr}.site-overview-scroll{overflow-x:auto}.site-overview-intro{flex-direction:column}}
</style>
<div class="site-overview">
    <div class="site-overview-intro"><div><p>Manage your website content and see recent contact inquiries in one place.</p></div><a class="site-overview-button" href="https://www.huxentech.com/" target="_blank" rel="noopener noreferrer">View live website ↗</a></div>
    <div class="site-overview-grid">
        <section class="card">
            <div class="site-overview-section-head"><h2>Website inquiries</h2><span class="site-overview-tag">Last 14 days</span></div>
            <p class="site-overview-copy">Contact form records in your CRM, including any test submissions.</p>
            <div class="site-overview-number">{{ number_format($total) }}</div><p class="site-overview-copy">Total inquiries</p>
            @php($maximum = max(1, max($days)))
            <div class="site-chart" role="img" aria-label="Contact form inquiries over the last 14 days">
                @foreach ($days as $date => $count)<div class="site-chart-col" title="{{ $date }}: {{ $count }}"><div class="site-chart-bar" style="height:{{ $count ? max(2, round($count / $maximum * 100)) : 0 }}%"></div></div>@endforeach
            </div>
            <div class="site-chart-caption"><span>{{ array_key_first($days) }}</span><span>{{ array_key_last($days) }}</span></div>
        </section>
        <section class="card">
            <h2>Manage your website</h2>
            <a class="site-overview-link" href="{{ route('admin.website.index') }}">Pages and SEO →<span>Edit English and Chinese page content</span></a>
            <a class="site-overview-link" href="{{ route('admin.website.media') }}">Media library →<span>Upload and find website images</span></a>
            <h2 style="margin-top:1.5rem">Visits and clicks</h2><p class="site-overview-copy">Analytics is not connected yet.</p>
        </section>
    </div>
    <section class="card site-overview-scroll">
        <div class="site-overview-section-head"><h2>Recent inquiries</h2><span class="site-overview-tag">Latest 8</span></div>
        @if ($recent->isEmpty()) <p class="site-overview-copy">No contact form inquiries found.</p>
        @else <table class="site-overview-table"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Received</th></tr></thead><tbody>@foreach ($recent as $inquiry)<tr><td>{{ $inquiry->name }}</td><td>{{ $inquiry->email }}</td><td>{{ $inquiry->getRawOriginal('status') }}</td><td>{{ $inquiry->created_at?->format('Y-m-d H:i') }}</td></tr>@endforeach</tbody></table> @endif
    </section>
</div>
@endsection
