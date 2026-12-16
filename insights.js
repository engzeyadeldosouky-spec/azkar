/* رصد أخطاء الصفحة وتحليلات الزيارة — بنيان
   ---------------------------------------------------------------------
   ملف واحد صغير بيوصّل خدمتين، وبيتصرّف زي track.js بالظبط: بيشتغل على
   نسخة Cloudflare بس (binyan.pages.dev)، فما بيبعتش حاجة من نسخة GitHub
   ولا من التطبيق المثبَّت على الهاتف ولا من نسخة المعاينة المحلّية.

   ١) Sentry — رصد أخطاء الجافاسكربت. بنحمّل «Loader Script» بتاع المشروع
      (سطر واحد)، والـSDK نفسه بيتحمّل من CDN سنتري بعده، فحجم الموقع ما
      بيكبرش. الخطأ بيوصل بمساره ورقم السطر ونوع المتصفّح.

   ٢) PostHog — تحليلات الزيارة: أي صفحة بتتفتح، وأي صفحة الزائر بيسيبها،
      وأي زرار بيتضغط (واللي ما بيتضغطش، لأنه بيظهر كحدث ناقص في القِمَع).
      بلا تسجيل جلسات، وبلا ملفات تعريف ارتباط (التخزين localStorage)،
      وبلا ملفّات شخصية للزائر المجهول (person_profiles: identified_only).

   سياسة المحتوى في _headers بتسمح بالنطاقات دي؛ لو اتغيّر مشروع في
   الخدمتين، لازم يتغيّر هنا وفي _headers مع بعض. */
(function () {
  'use strict';

  var host = location.hostname || '';
  if (!/(^|\.)binyan\.pages\.dev$/i.test(host)) { return; }

  var SENTRY_LOADER = 'https://js-de.sentry-cdn.com/cb8c8cd96bbb3acf3685bd37f541acb5.min.js';

  var POSTHOG_KEY = 'phc_yppvFTEFhpJtSZcA2Twet69D5bcscWX3MxPnMgv4NSHC';
  var POSTHOG_ASSETS = 'https://eu-assets.i.posthog.com/static/array.js';
  var POSTHOG_HOST = 'https://eu.i.posthog.com';

  function addScript(src, attrs, onload) {
    try {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      if (attrs) {
        for (var k in attrs) {
          if (Object.prototype.hasOwnProperty.call(attrs, k)) { s.setAttribute(k, attrs[k]); }
        }
      }
      if (onload) { s.onload = onload; }
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { /* الرصد ما بيعطّلش الصفحة أبدًا */ }
  }

  addScript(SENTRY_LOADER, { crossorigin: 'anonymous' });

  addScript(POSTHOG_ASSETS, null, function () {
    try {
      if (!window.posthog || typeof window.posthog.init !== 'function') { return; }
      window.posthog.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        ui_host: 'https://eu.posthog.com',
        persistence: 'localStorage',
        person_profiles: 'identified_only',
        disable_session_recording: true,
        respect_dnt: true,
        autocapture: true,
        capture_pageview: true,
        capture_pageleave: true,
        disable_surveys: true,
        disable_external_dependency_loading: true
      });
    } catch (e) { /* نفس السبب */ }
  });
})();
