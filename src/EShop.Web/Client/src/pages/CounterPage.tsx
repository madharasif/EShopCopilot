import { incrementCounter } from "../store";
import { useAppDispatch, useAppSelector } from "../hooks";

export function CounterPage() {
  const count = useAppSelector((state) => state.shop.counter);
  const dispatch = useAppDispatch();
  return <><div className="page-heading"><span className="eyebrow">SAMPLE</span><h1>Counter</h1></div><section className="card narrow-card"><div className="card-body"><p className="counter-value" role="status">Current count: {count}</p><button className="button primary" onClick={() => dispatch(incrementCounter())}>Click me</button></div></section></>;
}
