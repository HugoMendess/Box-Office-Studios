package com.boxofficestudios.app;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // O app não desenha embaixo das barras do Android: o Capacitor reserva o espaço
        // delas (a página não usa viewport-fit=cover). A faixa reservada fica escura.
        getWindow().setBackgroundDrawable(new ColorDrawable(Color.parseColor("#0b0a10")));
        getWindow().getDecorView().setBackgroundColor(Color.parseColor("#0b0a10"));
        // Sem zoom: pinça e tamanho de fonte do sistema não quebram o layout do jogo.
        WebSettings settings = getBridge().getWebView().getSettings();
        settings.setTextZoom(100);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
    }
}
