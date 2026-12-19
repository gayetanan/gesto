interface Props {
  message?: string;
}
function FieldError({ message }: Props) {
  return <p className="text-red-400 text-sm">{message}</p>;
}

export default FieldError;
