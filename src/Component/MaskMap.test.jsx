import { act, render } from "@testing-library/react";
import { MarkerClusterGroup } from "leaflet.markercluster";
import { Provider } from "react-redux";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { updateLocation } from "../redux/action";
import { store } from "../redux/store";
import MaskMap from "./MaskMap";

const pharmacy = (id, lon, name = id) => ({
  properties: { id, name, address: "", phone: "", mask_adult: 5, mask_child: 0 },
  geometry: { coordinates: [lon, 25] },
});
const map = (stores) => (
  <Provider store={store}>
    <MaskMap stores={stores} />
  </Provider>
);

let groups;
beforeEach(() => {
  groups = new Set();
  const addLayers = MarkerClusterGroup.prototype.addLayers;
  vi.spyOn(MarkerClusterGroup.prototype, "addLayers").mockImplementation(
    function (...args) {
      groups.add(this);
      return addLayers.apply(this, args);
    },
  );
});
afterEach(() => vi.restoreAllMocks());

const layers = () => [...groups].flatMap((group) => group.getLayers());

test("shows every store and replaces them when the data changes", () => {
  const { rerender } = render(map([]));
  expect(layers()).toHaveLength(0);
  rerender(map([pharmacy("a", 121), pharmacy("b", 122)]));
  expect(layers()).toHaveLength(2);
  rerender(map([pharmacy("c", 123)]));
  expect(layers().map((l) => l.getLatLng().lng)).toEqual([123]);
});

test("does not render HTML from the store data", () => {
  const name = `<img src=x onerror="alert(1)"> & 'x'`;
  const { container } = render(map([pharmacy("a", 121, name)]));
  expect(layers()[0].getPopup().getContent()).not.toContain("<img src=x");
  act(() => store.dispatch(updateLocation([25, 121])));
  expect(container.querySelector(".store-name").textContent).toBe(name);
  expect(container.querySelector("[onerror]")).toBeNull();
});
