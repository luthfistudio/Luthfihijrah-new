package com.luthfihijrah.app.widgets;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

  @PluginMethod
  public void syncCity(PluginCall call) {
    String name = call.getString("name", "DKI Jakarta");
    String province = call.getString("province", "Jakarta");
    Double lat = call.getDouble("lat", -6.2088);
    Double lng = call.getDouble("lng", 106.8456);
    String timeZone = call.getString("timeZone", "Asia/Jakarta");

    Context ctx = getContext();
    SharedPreferences prefs = ctx.getSharedPreferences(IslamicWidgetHelper.PREFS_NAME, Context.MODE_PRIVATE);
    prefs.edit()
        .putString(IslamicWidgetHelper.KEY_CITY_NAME, name)
        .putString(IslamicWidgetHelper.KEY_CITY_PROVINCE, province)
        .putFloat(IslamicWidgetHelper.KEY_LAT, lat != null ? lat.floatValue() : -6.2088f)
        .putFloat(IslamicWidgetHelper.KEY_LNG, lng != null ? lng.floatValue() : 106.8456f)
        .putString(IslamicWidgetHelper.KEY_TZ, timeZone)
        .apply();

    IslamicWidgetHelper.updateAllWidgets(ctx);

    JSObject res = new JSObject();
    res.put("updated", true);
    call.resolve(res);
  }

  @PluginMethod
  public void refreshAllWidgets(PluginCall call) {
    IslamicWidgetHelper.updateAllWidgets(getContext());
    JSObject res = new JSObject();
    res.put("updated", true);
    call.resolve(res);
  }
}
