interface SuccessStateProps {
  message: string;
}

export function SuccessState({ message }: SuccessStateProps) {
  return (
    <div>
      <p>{message}</p>
    </div>
  );
}
