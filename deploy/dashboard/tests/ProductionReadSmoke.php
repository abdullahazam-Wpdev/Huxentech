<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

require getcwd() . '/vendor/autoload.php';
$app = require getcwd() . '/bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();
$app->instance('request', Request::create('/admin/website', 'GET'));
$admin = new User();
$admin->id = 0;
$admin->role = 'Admin';
$admin->is_admin = true;
Auth::guard()->setUser($admin);
foreach (['/admin/website', '/admin/website/edit?path=work/index.html', '/admin/website/overview'] as $url) {
    $request = Request::create($url, 'GET');
    $response = $kernel->handle($request);
    if ($response->getStatusCode() !== 200) {
        throw new RuntimeException($url . ' returned ' . $response->getStatusCode());
    }
    $kernel->terminate($request, $response);
    echo $url . " read successfully\n";
}
