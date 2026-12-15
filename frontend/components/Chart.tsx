"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts";

/** ECharts wrapper: serializable option from the server, theme colors from CSS tokens, PNG export. */
export default function Chart({ option, height = 280, label, fileName }: {
  option: echarts.EChartsOption;
  height?: number;
  label: string; // accessible description of what the chart shows
  fileName: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const c = echarts.init(el.current, undefined, { renderer: "canvas" });
    chart.current = c;
    const paint = () => {
      const css = getComputedStyle(document.documentElement);
      const v = (k: string) => css.getPropertyValue(k).trim();
      c.setOption({
        color: [v("--accent"), v("--warn"), v("--good"), v("--bad")],
        textStyle: { color: v("--ink"), fontFamily: "inherit" },
        backgroundColor: "transparent",
        // server-built options may use "var(--token)" colors; resolve them against the current theme
        ...(JSON.parse(JSON.stringify(option).replace(/var\((--[\w-]+)\)/g, (_, k: string) => v(k))) as echarts.EChartsOption),
      }, true);
      // axis/legend text follow the theme
      c.setOption({
        legend: { textStyle: { color: v("--muted") } },
        xAxis: { axisLabel: { color: v("--muted") }, axisLine: { lineStyle: { color: v("--line") } }, splitLine: { lineStyle: { color: v("--line") } } },
        yAxis: { axisLabel: { color: v("--muted") }, axisLine: { lineStyle: { color: v("--line") } }, splitLine: { lineStyle: { color: v("--line") } } },
        ...(option.visualMap ? { visualMap: { inRange: { color: [v("--sunken"), v("--accent")] }, textStyle: { color: v("--muted") } } } : {}),
      });
    };
    paint();
    const themeObs = new MutationObserver(paint);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const sizeObs = new ResizeObserver(() => c.resize());
    sizeObs.observe(el.current);
    return () => { themeObs.disconnect(); sizeObs.disconnect(); c.dispose(); };
  }, [option]);

  function savePng() {
    const c = chart.current;
    if (!c) return;
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--panel").trim();
    const a = document.createElement("a");
    a.href = c.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: bg });
    a.download = `${fileName}.png`;
    a.click();
  }

  return (
    <div>
      <div ref={el} role="img" aria-label={label} style={{ height }} />
      <div className="mt-1 text-right">
        <button type="button" onClick={savePng} className="text-[11px] text-muted hover:text-ink">PNG 저장</button>
      </div>
    </div>
  );
}
