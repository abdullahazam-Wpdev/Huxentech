@extends('admin.layout')
@section('title', 'Website overview')
@section('heading', 'Website overview')
@section('content')
@include('admin.website.mobile')
<style>
.site-overview-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(14rem,1fr);gap:1rem}.site-overview-copy{color:#475569;line-height:1.5}.site-overview-number{font-size:2.4rem;font-weight:700;letter-spacing:-.03em}.site-chart{display:flex;align-items:end;gap:.4rem;height:10rem;border-bottom:1px solid #cbd5e1;margin-top:1.5rem}.site-chart-col{display:flex;align-items:end;flex:1;min-width:0;height:100%}.site-chart-bar{background:#6254c8;width:100%;min-height:0;border-radius:.25rem .25rem 0 0}.site-chart-caption{display:flex;justify-content:space-between;color:#64748b;font-size:.8rem;margin-top:.5rem}.site-overview-table{width:100%;border-collapse:collapse;text-align:left}.site-overview-table td,.site-overview-table th{border-bottom:1px solid #e2e8f0;padding:.7rem .35rem}.site-overview-table td{color:#475569}.site-overview-table th{font-size:.8rem;color:#475569}.site-overview-link{color:#174ea6;font-weight:600}@media(max-width:800px){.site-overview-grid{grid-template-columns:1fr}.site-overview-scroll{overflow-x:auto}}
</style>
<div class="site-overview-grid">
    <section class="card">
        <h2>Website inquiries</h2>
        <div class="site-overview-number">{{ number_format($total) }}</div>
        <p class="site-overview-copy">Contact form records in the existing CRM. This includes any test submissions.</p>
        @php($maximum = max(1, max($days)))
        <div class="site-chart" role="img" aria-label="Contact form inquiries over the last 14 days">
            @foreach ($days as $date => $count)
                <div class="site-chart-col" title="{{ $date }}: {{ $count }}"><div class="site-chart-bar" style="height:{{ $count ? max(2, round($count / $maximum * 100)) : 0 }}%"></div></div>
            @endforeach
        </div>
        <div class="site-chart-caption"><span>{{ array_key_first($days) }}</span><span>{{ array_key_last($days) }}</span></div>
    </section>
    <section class="card">
        <h2>Website management</h2>
        <p class="site-overview-copy">Update the current English and Chinese pages, with a saved version before each publication.</p>
        <a class="site-overview-link" href="{{ route('admin.website.index') }}">Manage pages →</a><br><br>
        <a class="site-overview-link" href="{{ route('admin.website.media') }}">Media library →</a>
        <h2 style="margin-top:2rem">Visits and clicks</h2>
        <p class="site-overview-copy">Analytics data is not connected yet. No estimates are shown.</p>
    </section>
</div>
<section class="card site-overview-scroll">
    <h2>Recent inquiries</h2>
    @if ($recent->isEmpty())
        <p class="site-overview-copy">No contact form inquiries found.</p>
    @else
        <table class="site-overview-table"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Received</th></tr></thead><tbody>
            @foreach ($recent as $inquiry)
                <tr><td>{{ $inquiry->name }}</td><td>{{ $inquiry->email }}</td><td>{{ $inquiry->getRawOriginal('status') }}</td><td>{{ $inquiry->created_at?->format('Y-m-d H:i') }}</td></tr>
            @endforeach
        </tbody></table>
    @endif
</section>
@endsection
