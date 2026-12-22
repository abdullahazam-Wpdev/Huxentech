<?php

use App\Http\Controllers\Admin\WebsiteController;
use Illuminate\Support\Facades\Route;

// Register inside the existing web routes, before the SPA fallback.
Route::middleware(['auth', 'admin', 'throttle:60,1'])->prefix('admin/website')->name('admin.website.')->group(function () {
    Route::get('/', [WebsiteController::class, 'index'])->name('index');
    Route::get('/showcase', [WebsiteController::class, 'showcase'])->name('showcase');
    Route::post('/showcase/hide', [WebsiteController::class, 'hideShowcase'])->name('showcase.hide');
    Route::get('/overview', [WebsiteController::class, 'overview'])->name('overview');
    Route::get('/media', [WebsiteController::class, 'media'])->name('media');
    Route::post('/media', [WebsiteController::class, 'upload'])->name('media.upload');
    Route::get('/edit', [WebsiteController::class, 'edit'])->name('edit');
    Route::post('/publish', [WebsiteController::class, 'update'])->name('update');
    Route::post('/restore', [WebsiteController::class, 'restore'])->name('restore');
});
