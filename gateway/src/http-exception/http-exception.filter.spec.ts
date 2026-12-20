import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter<HttpException>;
  let host: ArgumentsHost;
  let setHeaderMock: jest.Mock;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  let responseMock: {
    setHeader: jest.Mock;
    json: jest.Mock;
    status: jest.Mock;
  };

  beforeEach(() => {
    setHeaderMock = jest.fn();
    jsonMock = jest.fn();
    statusMock = jest.fn();

    responseMock = {
      setHeader: setHeaderMock,
      json: jsonMock,
      status: statusMock,
    };

    statusMock.mockReturnValue(responseMock);

    filter = new HttpExceptionFilter();
    host = {
      switchToHttp: () => ({
        getResponse: () => ({
          statusCode: HttpStatus.BAD_REQUEST,
          setHeader: setHeaderMock,
          json: jsonMock,
          status: statusMock,
        }),
        getRequest: () => ({
          url: '',
        }),
      }),
    } as unknown as ArgumentsHost;
  });

  it('should be defined', () => {
    expect(filter).toBeDefined();
  });

  it('should set application/problem+json as content type', () => {
    const exception = new HttpException('test', HttpStatus.BAD_REQUEST);
    filter.catch(exception, host);
    expect(setHeaderMock).toHaveBeenCalledWith('content-type', 'application/problem+json');
  });

  it('should send response in RFC 7807 format', () => {
    const exception = new HttpException('test', HttpStatus.BAD_REQUEST);
    filter.catch(exception, host);
    expect(jsonMock).toHaveBeenCalledWith({
      type: 'about:blank',
      title: 'Bad Request',
      status: 400,
      detail: 'test',
      instance: '',
    });
  });

  it('should use message from getResponse() when it is an object with message array (ValidationPipe style)', () => {
    const exception = new HttpException(
      { message: ['field must be a string'], error: 'Bad Request' },
      HttpStatus.BAD_REQUEST,
    );
    filter.catch(exception, host);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: 'field must be a string',
        title: 'Bad Request',
        status: 400,
      }),
    );
  });
});
