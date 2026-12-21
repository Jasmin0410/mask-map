import { act, render } from "@testing-library/react";
import { MarkerClusterGroup } from "leaflet.markercluster";
import { Provider } from "react-redux";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { store } from "../redux/store";
import MaskMap from "./MaskMap";

const pharmacy = (id, lon, adult = 5) => ({
  properties: { id, name: id, address: "", phone: "", mask_adult: adult, mask_child: 0 },
  geometry: { coordinates: [lon, 25] },
});
const respond = (features) =>
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ features }) });

let groups;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn());
  vi.spyOn(console, "error").mockImplementation(() => {});
  groups = new Set();
  const addLayers = MarkerClusterGroup.prototype.addLayers;
  vi.spyOn(MarkerClusterGroup.prototype, "addLayers").mockImplementation(
    function (...args) {
      groups.add(this);
      return addLayers.apply(this, args);
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const renderMap = async () => {
  render(<Provider store={store}><MaskMap /></Provider>);
  await act(() => vi.advanceTimersByTimeAsync(0));
};
const refresh = () => act(() => vi.advanceTimersByTimeAsync(60000));
const layers = () => [...groups].flatMap((group) => group.getLayers());

test("shows every store, including the last one", async () => {
  respond([pharmacy("a", 121), pharmacy("b", 122)]);
  await renderMap();
  expect(layers()).toHaveLength(2);
});

test("refreshing updates markers instead of stacking them", async () => {
  respond([pharmacy("a", 121), pharmacy("b", 122), pharmacy("c", 123)]);
  await renderMap();
  const first = layers().find((l) => l.getLatLng().lng === 121);

  // a: new stock, b: moved, c: removed, d: new
  respond([pharmacy("a", 121, 99), pharmacy("b", 120), pharmacy("d", 119)]);
  await refresh();
  expect(layers().map((l) => l.getLatLng().lng).sort()).toEqual([119, 120, 121]);
  expect(layers()).toContain(first);
  expect(first.getPopup().getContent()).toContain("大人: 99");
});

test("a failed refresh keeps the existing markers", async () => {
  respond([pharmacy("a", 121)]);
  await renderMap();
  fetch.mockRejectedValueOnce(new Error("offline"));
  await refresh();
  fetch.mockResolvedValueOnce({ ok: false, status: 500 });
  await refresh();
  expect(layers()).toHaveLength(1);
});
